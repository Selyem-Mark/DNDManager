package hu.unideb.inf.DNDManager.service.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public record CharacterCreateRequest(
        @NotNull Long user,
        @NotBlank @Size(max = 100) String name,
        @Size(max = 100) String race,
        @Min(1) Integer lvl,
        Integer str,
        Integer dex,
        Integer con,
        Integer inte,
        Integer wis,
        Integer cha,
        @Size(max = 1000) String backGround,
        @Size(max = 1000) String desc,
        Integer currentHp,
        Integer maxHp,
        Integer ac,
        @Valid List<SpellSlotResponse> spellSlots,
        List<Long> feats,
        List<Long> spells
) {
}
