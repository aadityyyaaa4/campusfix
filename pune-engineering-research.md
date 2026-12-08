# Pune engineering and technology directory research

Scope requested: Pune district only, and engineering/technology colleges only. Pune city, Pimpri-Chinchwad and rural Pune district are included; Ahilyanagar, Nashik and other districts are excluded. No medical, arts, commerce or other non-engineering categories are included.

## Primary source and verified result

The Maharashtra State Common Entrance Test Cell's official A.Y. 2025–26 directory is titled “First Year Under Graduate Technical Courses in Engineering and Technology (4 Years) & Master of Engineering and Technology (Integrated 5 Years) Admissions”. It contains 372 institutes statewide, so it is not itself a Pune-only roster: https://fe2025.mahacet.org/StaticPages/frmInstituteList

Each official institute-summary page publishes the institute name, address, region and district. Example: code 06206 explicitly lists District=Pune and identifies Pune District Education Association's College of Engineering, Manjari(Bk), Hadapsar, Pune: https://fe2025.mahacet.org/StaticPages/frmInstituteSummary.aspx?InstituteCode=06206

All 372 CAP institute codes in the official roster were checked against their individual official summary pages. All pages responded and the District field was parsed with no errors. Exactly 78 showed District=Pune; the remaining 294 were other districts. A machine-readable manifest of all 78 matches, with CAP code, official name, address, status and individual source URL, is maintained in `data/pune-engineering-colleges-2025-26.json`.

This is the complete **2025–26 CET Cell CAP engineering/technology roster subset for District=Pune**, not a claim that every AICTE-approved institute, private autonomous university, diploma program or non-CAP provider is included. Completeness applies only to the 372-institute official CAP roster audited above.

## Cross-checks and exclusions

SPPU's official college search presents Pune, Ahilyanagar and Nashik as separate district choices, so SPPU-wide affiliation does not prove that an institution is in Pune district: https://sps.unipune.ac.in/APP/Student/CollegeSearch/CollegeSearch

AICTE's institutions page returned no extractable content in this research pass and is not used to substantiate the current seed: https://www.aicte.gov.in/education/institutions

## Data-handling guardrails

Check current database records before writes and seed the college directory idempotently. Do not create test reports or change assignment of the one existing legacy report. Seeding directory entries does not create staff memberships or authorize staff access. Keep staff authorization admin-controlled; do not treat a directory college record as proof of a separately hosted server.
