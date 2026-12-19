#!/bin/sh
set -eu

# The Kubernetes image is served at the domain root. GitHub Pages uses a project subpath.
find . -type f \( -name '*.html' -o -path './sitemap.xml' -o -path './sitemap.txt' \
    -o -path './updates.xml' -o -path './engineering-tools/assets/app.js' \) \
    -exec sed -i 's|https://electro-industrial-works\.github\.io/EIW-Automation-Releases/|https://eiwtools.com/|g' {} +

printf '%s\n' 'User-agent: *' 'Disallow:' 'Sitemap: https://eiwtools.com/sitemap.xml' > robots.txt
