# DARE Open Data

DARE Open Data is the federated discovery layer for public datasets from Zimbabwe, Africa and global research/data providers.

## Current release
- Searchable directory of 12 data domains.
- Curated provider directory covering Zimbabwean, African and global sources.
- Region and subject filters.
- Direct links to authoritative provider portals.
- Explicit distinction between discovery, API access, and redistribution rights.

This release is a provider/domain catalogue, not a claim that DARE has harvested or mirrored every provider's records.

## Architecture principles
1. Federated first: query provider APIs and catalogues where available; do not mirror unnecessarily.
2. Rights-aware: store licence URI, access conditions, attribution, provenance and review status for every dataset.
3. Standards-based: adopt W3C DCAT 3 / DCAT-AP concepts; use DataCite identifiers and citation metadata where appropriate.
4. Preserve source authority: the originating provider remains authoritative for the dataset and its updates.
5. Safe publishing: exclude or protect personal, confidential and sensitive data; public availability alone is not permission to redistribute.
6. Incremental sync: record source, external identifier, checksum, harvest timestamp, source modified date and sync outcome.

## Canonical dataset record (planned)
- id: DARE internal UUID
- source_id: registered provider identifier
- external_id: provider persistent record identifier
- title, description, keywords, themes
- publisher, contact_point, spatial, temporal
- issued, modified, language
- landing_page, access_url, download_url, api_url
- media_type, byte_size, format
- license_uri, rights_statement, access_class
- provenance, citation, identifier
- harvested_at, source_modified_at, checksum, validation_status

## Initial providers
Zimbabwe: ZIMSTAT, Zimbabwe Geoportal.
Africa: African Development Bank Open Data, Africa Information Highway.
Global: World Bank, FAOSTAT, NASA Earthdata, Copernicus Climate Data Store, UNESCO UIS, WHO Global Health Observatory, GBIF, Humanitarian Data Exchange, Zenodo and Dataverse.

Provider links and access terms must be revalidated before production harvesting. Provider APIs may require registration, keys, rate limits or dataset-specific conditions.

## Roadmap
1. Provider registry and dataset catalogue schema.
2. DCAT-compatible metadata normalisation and deduplication.
3. CKAN, DCAT, OAI-PMH, World Bank API, GBIF API and Zenodo API connectors.
4. Scheduled incremental harvesting with retries, rate limiting and per-source health reporting.
5. Rights and privacy review before mirroring files.
6. Search, facets, preview, citation export and permitted downloads.
7. Geospatial previews using PostGIS and GeoJSON.
8. AI-assisted analysis grounded in dataset metadata and cited source records.

## Deployment
The frontend is part of the existing Vite/React application and uses the repository's existing Vercel integration. No credentials or provider API keys are required for this directory-only release.
