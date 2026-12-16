# Foamoré Studio
Cloudflare Pages • main • python3 build.py • site • nodejs_compat
D1 DB binding. CREATE TABLE studio(k TEXT PRIMARY KEY, v BLOB, rev INTEGER DEFAULT 1).
De toegangscode staat uitsluitend als SHA256-digest in D1 onder auth. Gebruik een lange willekeurige code.
De build haalt ontbrekende publieke media uit media.json bij het eigen domein op en controleert de SHA256. Bewaar ook de originele media als back-up.
CRM via /dashboard/ → Klanten & opdrachten. Gebruik voor alle bedragen dezelfde btw-basis. Registreer kosten één keer. CSV-import en Agenda zijn handmatig. Webaanvragen komen in Aanvragen, zonder e-mailmelding.
