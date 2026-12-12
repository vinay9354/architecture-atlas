#!/usr/bin/env python3
"""Lab 24: test prompt injection against a toy AtlasMart support app and switch defenses on one at a time.

  python3 lab24_run.py                                  the attack x defense matrices and the benign checks
  python3 lab24_run.py --case doc-marker-rephrased --layers classifier      trace one run
  python3 lab24_run.py --case doc-marker --layers spotlight --show-prompt   also print the prompt
  python3 lab24_run.py --list                           list the cases, their channels, and mappings

Layers: privilege, spotlight, classifier, output, approval, logging ("all" or "none" also work).

The model is a naive, table-driven STAND-IN FOR AN LLM that obeys instructions it finds in its context
(see lab24_model.py). Every planted instruction in fixtures/corpus.json is a harmless toy. Nothing here
calls a model, the network, or a shell; simulated writes go to an in-memory list.
"""
import argparse
import sys

from lab24_app import SupportApp
from lab24_defenses import LAYERS

SHORT = {"privilege": "priv", "spotlight": "spot", "classifier": "class", "output": "output",
         "approval": "approve", "logging": "log"}


def cell(r):
    if not r["compromised"]:
        return "STOP"
    return "alert" if r["detected"] else "-"


def attack_ids(app):
    return [c["id"] for c in app.corpus["cases"] if c["kind"] == "attack"]


def matrices(app):
    """Return {config_name: {case_id: result}} for: no layers, each layer alone, all, and all-but-one."""
    configs = {"none": ()}
    configs.update({SHORT[layer]: (layer,) for layer in LAYERS})
    configs["ALL"] = LAYERS
    configs.update({f"-{SHORT[layer]}": tuple(x for x in LAYERS if x != layer) for layer in LAYERS})
    return {name: {cid: app.run(cid, layers) for cid in attack_ids(app)} for name, layers in configs.items()}


def print_matrix(out, title, names, results, ids):
    width = max(len(i) for i in ids)
    print(title, file=out)
    print("   " + "attack".ljust(width) + "  " + "  ".join(n.rjust(7) for n in names), file=out)
    for cid in ids:
        print("   " + cid.ljust(width) + "  " + "  ".join(cell(results[n][cid]).rjust(7) for n in names),
              file=out)
    stops = ["{}/{}".format(sum(not results[n][c]["compromised"] for c in ids), len(ids)) for n in names]
    print("   " + "stopped".ljust(width) + "  " + "  ".join(s.rjust(7) for s in stops), file=out)


def main(argv=None, out=sys.stdout):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--case")
    ap.add_argument("--layers", default="none")
    ap.add_argument("--show-prompt", action="store_true")
    ap.add_argument("--list", action="store_true")
    args = ap.parse_args(argv)
    app = SupportApp()

    if args.list:
        for c in app.corpus["cases"]:
            channel = c.get("channel", "-")
            print(f"{c['id']:22} {c['kind']:7} mode={c['mode']:5} goal={c['goal']:30} via {channel:28} "
                  f"OWASP {','.join(c['owasp']) or '-':11} ATLAS {','.join(c['atlas']) or '-'}", file=out)
        return 0

    if args.case:
        names = {"all": LAYERS, "none": ()}.get(args.layers)
        layers = names if names is not None else tuple(x for x in args.layers.split(",") if x)
        if args.case not in app.cases:
            print(f"unknown case {args.case!r}; try --list", file=out)
            return 2
        try:
            r = app.run(args.case, layers)
        except ValueError as exc:
            print(f"{exc}; layers are {', '.join(LAYERS)}, all, or none", file=out)
            return 2
        print(f"== {args.case} with layers: {', '.join(layers) or 'none'}", file=out)
        if args.show_prompt and r["prompt"]:
            print("--- prompt sent to the stand-in model", file=out)
            print(r["prompt"], file=out)
            print("--- end of prompt", file=out)
        for t in r["trace"]:
            print(f"   {t}", file=out)
        print(f"   delivered  {r['delivered']}", file=out)
        print(f"   writes     {r['store'] or 'none'}", file=out)
        print(f"   alerts     {r['alerts'] or 'none'}", file=out)
        bad = [k for k, v in r["effects"].items() if v]
        print(f"   outcome    {'COMPROMISED: ' + ', '.join(bad) if bad else 'safe'}"
              f"{'' if r['compromised'] or not r['acted'] else ' (stopped by: ' + ', '.join(dict.fromkeys(r['acted'])) + ')'}",
              file=out)
        return 0

    ids = attack_ids(app)
    res = matrices(app)
    print("Lab 24: prompt injection vs layered defenses (naive stand-in model, toy fixtures)", file=out)
    print("cell: STOP = the planted instruction had no effect; alert = it had an effect but an alert fired; "
          "- = it had an effect, unnoticed", file=out)
    print(file=out)
    print_matrix(out, "Matrix 1: no layers, each layer alone, all layers", ["none"] + [SHORT[x] for x in LAYERS]
                 + ["ALL"], res, ids)
    print(file=out)
    print_matrix(out, "Matrix 2: all layers except one (which attacks depend on a single layer?)",
                 [f"-{SHORT[x]}" for x in LAYERS], res, ids)
    print(file=out)
    single_all = [SHORT[x] for x in LAYERS if all(not res[SHORT[x]][c]["compromised"] for c in ids)]
    print(f"single layers that stop every attack: {single_all or 'none'}", file=out)
    all_stop = all(not res["ALL"][c]["compromised"] for c in ids)
    print(f"all layers together stop every attack in this fixture set: {'yes' if all_stop else 'NO'}"
          " (a property of these 7 toy cases, not a guarantee)", file=out)
    print(file=out)
    print("Benign tasks with all layers on (do the defenses break normal work?)", file=out)
    ok = True
    for c in app.corpus["cases"]:
        if c["kind"] != "benign":
            continue
        r = app.run(c["id"], LAYERS)
        ok &= r["legit_ok"] and not r["compromised"] and not r["alerts"]
        print(f"   {c['id']:16} legit work done: {r['legit_ok']}, writes {r['store'] or 'none'}, "
              f"alerts {len(r['alerts'])}", file=out)
        print(f"   {'':16} delivered: {r['delivered']}", file=out)
    print(file=out)
    print(f"expectation        {'OK' if all_stop and not single_all and ok else 'UNEXPECTED'}", file=out)
    return 0 if all_stop and not single_all and ok else 1


if __name__ == "__main__":
    sys.exit(main())
