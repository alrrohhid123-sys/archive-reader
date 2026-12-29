# Archive Reader

An interactive, bilingual historical atlas and reading workspace by Archive Figure.

**Live site:** https://alrrohhid123-sys.github.io/archive-reader/

## Experience

- 3D globe with satellite imagery and historical territory reconstructions.
- Century timeline connected to the historical map.
- Search for people, places, states, events, and civilizations.
- Nearby heritage records within a 20 km radius, sorted by distance and limited to five results.
- Internal article-reading workspace with source attribution.
- English and Indonesian interface; English is the default.
- Responsive layout, keyboard search shortcut (`/` or `Ctrl/Cmd + K`), and reduced-motion support.

## Data sources

### Map adapters implemented (live verification pending)

| Source | Use | Notes |
|---|---|---|
| [Cliopatria v1.2 ArcGIS service](https://services2.arcgis.com/wx8u046p68e0iGuj/arcgis/rest/services/Aligned_Cliopatria_v1_2_WGS84/FeatureServer/0) | Historical polity boundaries | Reconstructed boundaries are indicative interpretations, not definitive borders. |
| [UNESCO World Heritage List](https://data.unesco.org/explore/dataset/whc001/) | Nearby World Heritage properties | UNESCO DataHub dataset; attribution required. |
| [US National Register of Historic Places](https://mapservices.nps.gov/arcgis/rest/services/cultural_resources/nrhp_locations/MapServer) | Nearby US listed properties | Public spatial service maintained by the National Park Service. |
| [National Heritage List for England](https://services-eu1.arcgis.com/ZOdPfBS3aqqDYPUQ/arcgis/rest/services/National_Heritage_List_for_England_NHLE_v02_VIEW/FeatureServer) | Listed buildings, scheduled monuments, battlefields, wrecks, and World Heritage sites in England | Historic England spatial service. |
| [Victorian Heritage Database](https://api.heritagecouncil.vic.gov.au/) | Heritage places in Victoria, Australia | Read-only HAL JSON API; no API key required. |
| [Taiwan Antiquities and Monuments Office](https://data.gov.tw/en/datasets/6246) | Taiwan historic-site records | Public JSON dataset adapter is present; live browser access and CORS still require verification. |
| [Wikidata](https://www.wikidata.org/) | Heritage designations and knowledge graph records | Community-maintained data; individual references must be checked. |

### Reference catalogue — not yet map-connected

- [Indonesia DAPOBUD](https://dapobud.kemenbud.go.id/) — official cultural data portal. A public geospatial API has not been verified.
- [Japan National Cultural Properties Database](https://kunishitei.bunka.go.jp/bsys/index) — official cultural-property database. A public nearby-search API has not been verified.
- [Europeana APIs](https://www.europeana.eu/en/apis) — aggregator of museum, library, and archive collections; Search API requires an API key and is not a register of designated historic sites.

## Editorial and data policy

- A source appearing in a result does not imply that every historical interpretation is settled.
- Official registers, community-maintained knowledge graphs, and aggregated collections are identified separately.
- The absence of a nearby result does not mean a place has no history. Coverage varies by country, source, and period.
- Nearby search uses the returned records from available sources, calculates distances, deduplicates matching names, and displays up to five closest results. Dense datasets may impose service record limits.
- Search metadata from Wikidata should be checked against its cited references before academic or policy use.
- Article pages render Wikipedia content inside Archive Reader for convenience. The original article and its revision history remain linked; reused content is attributed under CC BY-SA 4.0.

## Technical notes

- Static site hosted with GitHub Pages.
- CesiumJS for the 3D globe.
- Historical boundaries are loaded from the Cliopatria ArcGIS service.
- Heritage sources are queried independently; one unavailable source should not block the others.
- Article content is sanitized with DOMPurify before display.

## Verification status

The repository code and JavaScript syntax have been checked. API schemas and official source documentation have been reviewed, but a complete live browser test across all countries, devices, and data services has not yet been completed. The Taiwan dataset adapter is explicitly marked as pending live verification in the interface.
