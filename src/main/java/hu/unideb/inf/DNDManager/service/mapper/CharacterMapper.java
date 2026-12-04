package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.CharacterEntity;
import hu.unideb.inf.DNDManager.data.entity.SpellSlotEntity;
import hu.unideb.inf.DNDManager.service.dto.CharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterUpdateRequest;
import hu.unideb.inf.DNDManager.service.dto.SpellSlotResponse;
import org.mapstruct.*;

import java.util.List;

@Mapper(
        componentModel = "spring",
        uses = {FeatMapper.class, SpellMapper.class},
        unmappedTargetPolicy = ReportingPolicy.ERROR,
        nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE
)
public interface CharacterMapper {
    @Mapping(target = "user", source = "user.id")
    CharacterResponse toResponse(CharacterEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "user", ignore = true)
    @Mapping(target = "classes", ignore = true)
    @Mapping(target = "spellSlots", ignore = true)
    @Mapping(target = "feats", ignore = true)
    @Mapping(target = "spells", ignore = true)
    CharacterEntity toEntity(CharacterCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "user", ignore = true)
    @Mapping(target = "classes", ignore = true)
    @Mapping(target = "spellSlots", ignore = true)
    @Mapping(target = "feats", ignore = true)
    @Mapping(target = "spells", ignore = true)
    void updateEntity(CharacterUpdateRequest request, @MappingTarget CharacterEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "character", ignore = true)
    SpellSlotEntity toSpellSlotEntity(SpellSlotResponse dto);

    default SpellSlotResponse toSpellSlotDto(SpellSlotEntity slot) {
        if (slot == null) {
            return null;
        }
        return new SpellSlotResponse(slot.getLevel(), slot.getMax(), slot.getUsed());
    }

    List<SpellSlotResponse> toSpellSlotDtoList(List<SpellSlotEntity> slots);
}