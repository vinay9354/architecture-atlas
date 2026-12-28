# Reviewing a page

Each lesson says whether a person has reviewed it. A review counts only when it is done by someone who knows the topic and
did not write the page. An AI tool can help you find problems, but its answer is not a review.

## Steps

1. Open a [page review issue](https://github.com/vinay9354/architecture-atlas/issues/new?template=page-review.yml), so
   that others know you are working on the page. The [beginner path](docs/paths.md) is a good place to start.
2. Go through the checklist. Fix small problems in a pull request. Describe bigger ones in the issue.
3. If the page is correct, add your GitHub name to its first lines: `reviewed_by: your-name`. Change `checked` only if
   you compared the facts with their sources again.

Security, compliance, cost and regulated industries need a reviewer with practical experience in that area.

## Checklist

**Facts**

- [ ] Limits, defaults, version behavior, standards and legal rules match the source that the page names, today.
- [ ] Nothing sounds more certain than its source, and no vendor's feature is presented as true for everyone.
- [ ] You get the same results when you calculate the examples and answers yourself.
- [ ] Every price, limit and benchmark has a source and a date. Invented numbers are labelled as invented.

**Diagrams and visuals**

- [ ] Each diagram matches the text, and its text version makes sense without the picture.
- [ ] Each visual gives the results that the page promises, also with the keyboard alone.

**Labs and exercises**

- [ ] The lab works as written on a clean computer, and its cleanup steps work.
- [ ] Each answer fits its question.

**Teaching**

- [ ] The page fits its level. Terms are explained and used as in the [glossary](docs/glossary/index.md).
- [ ] The knowledge check tests what the page promises to teach.
- [ ] The wording is original, and there are no secrets, personal data or details of real companies.
