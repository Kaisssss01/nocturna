#include <emscripten/bind.h>

#include <string>
#include <algorithm>

namespace nocturna
{
    std::string getEngineName()
    {
        return "Nocturna Core";
    }

    std::string getEngineVersion()
    {
        return "0.0.1";
    }

    int calculateHealth(int level, int endurance)
    {
        level = std::clamp(level, 1, 100);
        endurance = std::clamp(endurance, 0, 100);

        const int baseHealth = 100;
        const int levelBonus = level * 10;
        const int enduranceBonus = endurance * 5;

        return baseHealth + levelBonus + enduranceBonus;
    }

    int calculateMana(int level, int intelligence)
    {
        level = std::clamp(level, 1, 100);
        intelligence = std::clamp(intelligence, 0, 100);

        return 50 + level * 5 + intelligence * 8;
    }
}

EMSCRIPTEN_BINDINGS(nocturna_core)
{
    emscripten::function(
        "getEngineName",
        &nocturna::getEngineName
    );

    emscripten::function(
        "getEngineVersion",
        &nocturna::getEngineVersion
    );

    emscripten::function(
        "calculateHealth",
        &nocturna::calculateHealth
    );

    emscripten::function(
        "calculateMana",
        &nocturna::calculateMana
    );
}
