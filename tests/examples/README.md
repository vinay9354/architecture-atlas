# Lab tests

One file per lab. Each runs the lab's code and checks the results that its page describes. The labs need Python 3.12 or
later, and PyYAML for labs 12, 13 and 14.

```bash
python3 -m venv .venv
source .venv/bin/activate              # Windows: .venv\Scripts\activate
pip install -r labs/requirements.txt
python -m unittest discover -s tests -t .
```

To test one lab, name it: `python -m unittest tests.examples.test_lab08 -v`.

The Lab 15 tests also run Terraform or OpenTofu when one of them is installed. Its module uses no provider and creates
nothing.
