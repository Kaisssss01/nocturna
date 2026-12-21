#!/usr/bin/env bash

set -euo pipefail

echo "======================================"
echo "       NOCTURNA PROJECT SETUP"
echo "======================================"

# ==========================================
# C++ CORE
# ==========================================

modules=(
    character
    inventory
    equipment
    attributes
    abilities
    effects
    relationships
    world
    generators
    serialization
    utils
)

for module in "${modules[@]}"; do
    mkdir -p "core/include/$module"
    mkdir -p "core/src/$module"
done

mkdir -p core/bindings

touch core/bindings/bindings.cpp

# Character
touch core/include/character/Character.hpp
touch core/src/character/Character.cpp

touch core/include/character/CharacterManager.hpp
touch core/src/character/CharacterManager.cpp

# Inventory
touch core/include/inventory/Item.hpp
touch core/src/inventory/Item.cpp

touch core/include/inventory/Inventory.hpp
touch core/src/inventory/Inventory.cpp

# Equipment
touch core/include/equipment/Equipment.hpp
touch core/src/equipment/Equipment.cpp

# Attributes
touch core/include/attributes/Attribute.hpp
touch core/src/attributes/Attribute.cpp

touch core/include/attributes/AttributeManager.hpp
touch core/src/attributes/AttributeManager.cpp

# Abilities
touch core/include/abilities/Ability.hpp
touch core/src/abilities/Ability.cpp

# Effects
touch core/include/effects/Effect.hpp
touch core/src/effects/Effect.cpp

# Relationships
touch core/include/relationships/Relationship.hpp
touch core/src/relationships/Relationship.cpp

# World
touch core/include/world/World.hpp
touch core/src/world/World.cpp

# Generators
touch core/include/generators/CharacterGenerator.hpp
touch core/src/generators/CharacterGenerator.cpp

# Serialization
touch core/include/serialization/JsonSerializer.hpp
touch core/src/serialization/JsonSerializer.cpp

# Utils
touch core/include/utils/Random.hpp
touch core/src/utils/Random.cpp

# ==========================================
# WEB
# ==========================================

mkdir -p web/wasm

touch web/index.html
touch web/manifest.webmanifest
touch web/service-worker.js

# ==========================================
# CSS
# ==========================================

mkdir -p web/css/{base,components,layouts,themes,pages,animations}

touch web/css/main.css

touch web/css/base/reset.css
touch web/css/base/variables.css
touch web/css/base/typography.css
touch web/css/base/scrollbar.css

touch web/css/layouts/app.css
touch web/css/layouts/sidebar.css
touch web/css/layouts/header.css
touch web/css/layouts/content.css
touch web/css/layouts/responsive.css

touch web/css/components/buttons.css
touch web/css/components/inputs.css
touch web/css/components/cards.css
touch web/css/components/modals.css
touch web/css/components/tooltips.css
touch web/css/components/dropdown.css
touch web/css/components/notifications.css
touch web/css/components/progressbar.css

touch web/css/pages/dashboard.css
touch web/css/pages/character.css
touch web/css/pages/inventory.css
touch web/css/pages/equipment.css
touch web/css/pages/abilities.css
touch web/css/pages/relationships.css
touch web/css/pages/settings.css
touch web/css/pages/world.css

touch web/css/themes/nocturna.css
touch web/css/themes/bloodmoon.css
touch web/css/themes/abyss.css

touch web/css/animations/transitions.css
touch web/css/animations/particles.css
touch web/css/animations/effects.css

# ==========================================
# JAVASCRIPT
# ==========================================

mkdir -p web/js/{core,components,pages,storage,services,viewer3d,utils}

touch web/js/app.js

touch web/js/core/wasm.js
touch web/js/core/router.js
touch web/js/core/state.js
touch web/js/core/events.js

touch web/js/components/sidebar.js
touch web/js/components/header.js
touch web/js/components/modal.js
touch web/js/components/notifications.js
touch web/js/components/tooltip.js

touch web/js/pages/dashboard.js
touch web/js/pages/character.js
touch web/js/pages/inventory.js
touch web/js/pages/equipment.js
touch web/js/pages/abilities.js
touch web/js/pages/relationships.js
touch web/js/pages/settings.js
touch web/js/pages/world.js

touch web/js/storage/database.js
touch web/js/storage/characters.js
touch web/js/storage/settings.js
touch web/js/storage/autosave.js

touch web/js/services/import.js
touch web/js/services/export.js
touch web/js/services/theme.js
touch web/js/services/localization.js

touch web/js/viewer3d/viewer.js
touch web/js/viewer3d/loader.js
touch web/js/viewer3d/camera.js
touch web/js/viewer3d/lighting.js
touch web/js/viewer3d/animations.js

touch web/js/utils/helpers.js
touch web/js/utils/validation.js

# ==========================================
# ASSETS
# ==========================================

mkdir -p web/assets/fonts
mkdir -p web/assets/icons/{ui,items,abilities,attributes}
mkdir -p web/assets/images/{characters,portraits,placeholders}
mkdir -p web/assets/textures/{metal,leather,paper,noise}
mkdir -p web/assets/backgrounds
mkdir -p web/assets/sounds/{ui,ambient}
mkdir -p web/assets/models/{characters,weapons,armor}
mkdir -p web/assets/shaders

# ==========================================
# DATA
# ==========================================

mkdir -p web/data/{templates,examples,presets,schemas}

for file in \
    web/data/templates/character.json \
    web/data/templates/item.json \
    web/data/templates/world.json \
    web/data/examples/example-character.json \
    web/data/presets/dark-fantasy.json \
    web/data/schemas/character.schema.json \
    web/data/schemas/item.schema.json
do
    if [[ ! -e "$file" ]]; then
        printf '{}\n' > "$file"
    fi
done

# ==========================================
# LANGUAGES
# ==========================================

mkdir -p web/locales

for lang in ru en; do
    if [[ ! -e "web/locales/$lang.json" ]]; then
        printf '{}\n' > "web/locales/$lang.json"
    fi
done

# ==========================================
# EXTERNAL LIBRARIES
# ==========================================

mkdir -p web/vendor/three
mkdir -p external/nlohmann

# ==========================================
# TESTS
# ==========================================

mkdir -p tests/{core,web}

touch tests/core/test_character.cpp
touch tests/core/test_inventory.cpp
touch tests/core/test_attributes.cpp

# ==========================================
# BUILD AND SCRIPTS
# ==========================================

mkdir -p scripts
mkdir -p build/{native,wasm}

touch scripts/build.sh
touch scripts/run.sh

chmod +x scripts/build.sh
chmod +x scripts/run.sh

# ==========================================
# DOCUMENTATION
# ==========================================

mkdir -p docs

touch docs/architecture.md
touch docs/wasm.md
touch docs/json-format.md
touch docs/design.md

# ==========================================
# GITHUB
# ==========================================

mkdir -p .github/workflows

# ==========================================
# ROOT
# ==========================================

touch CMakeLists.txt
touch README.md
touch ROADMAP.md
touch CHANGELOG.md
touch .editorconfig

if [[ ! -e .gitignore ]]; then
    cat > .gitignore <<'GITIGNORE'
# Build
/build/

# Generated WebAssembly files
/web/wasm/*

# C++ artifacts
*.o
*.a
*.so
*.exe
*.out

# CMake
CMakeCache.txt
CMakeFiles/
cmake-build-*/
compile_commands.json

# IDE
.idea/
.vscode/
.cache/
.clangd/

# System
.DS_Store
Thumbs.db

# Temporary files
*.log
*.tmp
*.swp
*~

# Local environment
.env
.env.local

# Private user data
userdata/
backups/
GITIGNORE
fi

# Preserve empty asset directories in Git
find web/assets -type d -empty -exec touch {}/.gitkeep \;

echo ""
echo "======================================"
echo "     NOCTURNA STRUCTURE CREATED"
echo "======================================"
echo ""

echo "Project: $(pwd)"
echo "Files: $(find . -type f | wc -l)"
echo "Directories: $(find . -type d | wc -l)"

echo ""
echo "Setup completed."
