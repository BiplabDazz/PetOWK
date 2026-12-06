# Release checklist

- [x] Source-only archive with normalized paths, lockfiles, MIT license and example configuration.
- [x] Documentation, issue templates, pull request template and CI configuration prepared.
- [ ] Maintainer confirms rights to redistribute logos and images.
- [ ] Review exact staged tree for secrets and private identifiers; enable GitHub secret scanning where available.
- [ ] Run CI and resolve failures; run npm audit in both packages.
- [ ] Verify live Ollama and review veterinary content.
- [ ] Capture real application screenshots with synthetic data, if desired.
- [ ] Publish a development-preview release only after review; do not represent as production-ready.

The migration script was changed to use dotenv and pg for portability; runtime behavior and CI have not been executed in this environment. The CI database password is a disposable test fixture, not a production credential. Package versions and application features were otherwise retained.
