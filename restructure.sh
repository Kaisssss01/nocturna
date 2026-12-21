#!/usr/bin/env bash

set -euo pipefail

echo "========================================"
echo "           АРХИВ ЛИЧНОСТЕЙ"
echo "      Обновление структуры проекта"
echo "========================================"

# ======================================
# BACKEND C++
# ======================================

mkdir -p backend/{src,include}

backend_modules=(
    auth
    users
    persons
    revisions
    templates
    sections
    permissions
    storage
    database
    services
    controllers
    utils
)

for module in "${backend_modules[@]}"; do
    mkdir -p "backend/src/$module"
    mkdir -p "backend/include/$module"
done

mkdir -p backend/config
mkdir -p backend/migrations
mkdir -p backend/tests

touch backend/CMakeLists.txt
touch backend/src/main.cpp

# ======================================
# C++ CLASSES
# ======================================

cpp_class() {
    local module="$1"
    local name="$2"

    touch "backend/include/$module/$name.hpp"
    touch "backend/src/$module/$name.cpp"
}

cpp_class auth AuthService
cpp_class auth SessionManager

cpp_class users User
cpp_class users UserService

cpp_class persons Person
cpp_class persons PersonService
cpp_class persons PersonRepository

cpp_class revisions Revision
cpp_class revisions RevisionService
cpp_class revisions RevisionDiff

cpp_class templates PersonTemplate
cpp_class templates TemplateService

cpp_class sections Section
cpp_class sections Field
cpp_class sections FieldValidator

cpp_class permissions PermissionService

cpp_class storage Asset
cpp_class storage AssetService

cpp_class database Database

cpp_class controllers AuthController
cpp_class controllers PersonController
cpp_class controllers RevisionController
cpp_class controllers AssetController

# ======================================
# DATABASE
# ======================================

touch backend/migrations/001_users.sql
touch backend/migrations/002_persons.sql
touch backend/migrations/003_revisions.sql
touch backend/migrations/004_assets.sql
touch backend/migrations/005_templates.sql

# ======================================
# SHARED C++ LOGIC
# ======================================

mkdir -p core/{include,src}/{document,templates,statistics}

touch core/include/document/Document.hpp
touch core/src/document/Document.cpp

touch core/include/document/Section.hpp
touch core/src/document/Section.cpp

touch core/include/document/Field.hpp
touch core/src/document/Field.cpp

touch core/include/statistics/TextStatistics.hpp
touch core/src/statistics/TextStatistics.cpp

# ======================================
# FRONTEND PAGES
# ======================================

mkdir -p web/js/pages
mkdir -p web/css/pages

pages=(
    menu
    library
    drafts
    create
    template-builder
    editor
    reader
    revisions
    compare
    settings
    profile
    about
)

for page in "${pages[@]}"; do
    touch "web/js/pages/$page.js"
    touch "web/css/pages/$page.css"
done

# ======================================
# TEXT EDITOR
# ======================================

mkdir -p web/js/editor/{extensions,tools,fields}
mkdir -p web/css/editor

editor_modules=(
    editor
    toolbar
    formatting
    symbols
    tables
    dividers
    sections
    images
    links
    autosave
    statistics
    history
    typography
)

for module in "${editor_modules[@]}"; do
    touch "web/js/editor/$module.js"
    touch "web/css/editor/$module.css"
done

# ======================================
# FIELD TYPES
# ======================================

fields=(
    text
    richtext
    number
    progress
    percentage
    rank
    list
    table
    image
    gallery
    combined
    date
    relationship
    custom
)

for field in "${fields[@]}"; do
    touch "web/js/editor/fields/$field.js"
done

# ======================================
# API
# ======================================

mkdir -p web/js/api

touch web/js/api/client.js
touch web/js/api/auth.js
touch web/js/api/persons.js
touch web/js/api/revisions.js
touch web/js/api/assets.js
touch web/js/api/templates.js

# ======================================
# SETTINGS
# ======================================

mkdir -p web/js/settings
mkdir -p web/css/settings

settings=(
    appearance
    typography
    layout
    themes
    editor
    sound
    performance
    accessibility
    storage
    account
)

for setting in "${settings[@]}"; do
    touch "web/js/settings/$setting.js"
    touch "web/css/settings/$setting.css"
done

# ======================================
# DEVICE LAYOUTS
# ======================================

mkdir -p web/css/devices

touch web/css/devices/desktop.css
touch web/css/devices/mobile.css
touch web/css/devices/tablet.css

touch web/js/core/device.js
touch web/js/core/navigation.js

# ======================================
# THEMES
# ======================================

themes=(
    ancient-archive
    bloodmoon
    abyss
    ashes
    parchment
    forest
    midnight
    custom
)

for theme in "${themes[@]}"; do
    touch "web/css/themes/$theme.css"
done

# ======================================
# COMPONENTS
# ======================================

components=(
    menu-button
    person-card
    author-badge
    revision-card
    portrait
    gallery
    section-picker
    field-settings
    symbol-picker
    font-picker
    confirmation
    authentication
    publish-dialog
    context-menu
    search
    tooltip
)

for component in "${components[@]}"; do
    touch "web/js/components/$component.js"
    touch "web/css/components/$component.css"
done

# ======================================
# STORAGE
# ======================================

touch web/js/storage/drafts.js
touch web/js/storage/favorites.js
touch web/js/storage/preferences.js
touch web/js/storage/recent.js

# ======================================
# ASSETS
# ======================================

mkdir -p web/assets/backgrounds/{menu,library,editor,themes}

mkdir -p web/assets/ornaments/{dividers,corners,frames,symbols}

# ======================================
# DATA
# ======================================

mkdir -p web/data/{fields,symbols,dividers,fonts,themes}

json_file() {
    if [[ ! -e "$1" ]]; then
        printf '%s\n' "$2" > "$1"
    fi
}

json_file web/data/templates/empty.json '{}'
json_file web/data/templates/full.json '{}'
json_file web/data/templates/fantasy.json '{}'
json_file web/data/templates/modern.json '{}'

json_file web/data/fields/catalog.json '[]'
json_file web/data/symbols/catalog.json '[]'
json_file web/data/dividers/catalog.json '[]'
json_file web/data/fonts/catalog.json '[]'
json_file web/data/themes/catalog.json '[]'

# ======================================
# DOCUMENTATION
# ======================================

touch docs/editor.md
touch docs/permissions.md
touch docs/revisions.md
touch docs/database.md
touch docs/templates.md
touch docs/api.md
touch docs/themes.md

# ======================================
# PRIVATE SERVER STORAGE
# ======================================

mkdir -p storage/{uploads,portraits,models,backups}

if ! grep -qxF '/storage/' .gitignore; then
    printf '\n/storage/\n' >> .gitignore
fi

if ! grep -qxF '/backend/config/local.json' .gitignore; then
    printf '/backend/config/local.json\n' >> .gitignore
fi

echo ""
echo "Структура обновлена."
