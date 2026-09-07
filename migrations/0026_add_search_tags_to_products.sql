-- Alternate search terms (regional-language names, common misspellings,
-- etc.) so a product shows up even when searched for by a name other than
-- its title — e.g. "elakaya" finding cardamom, "ari" finding rice.
-- Comma-separated free text, never shown on the storefront — search only.
ALTER TABLE products ADD COLUMN search_tags TEXT;
