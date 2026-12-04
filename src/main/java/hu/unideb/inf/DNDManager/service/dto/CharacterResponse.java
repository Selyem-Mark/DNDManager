package hu.unideb.inf.DNDManager.service.dto;

import java.util.List;

public record CharacterResponse(
        Long id,
        Long user,
        String name,
        String race,
        Integer lvl,
        Integer str,
        Integer dex,
        Integer con,
        Integer inte,
        Integer wis,
        Integer cha,
        String backGround,
        String desc,
        Integer currentHp,
        Integer maxHp,
        Integer ac,
        List<SpellSlotResponse> spellSlots,
        List<FeatResponse> feats,
        List<SpellResponse> spells
) {
}
