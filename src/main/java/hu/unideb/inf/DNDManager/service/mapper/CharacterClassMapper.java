package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.CharacterClassEntity;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassUpdateRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface CharacterClassMapper {
    @Mapping(target = "character", source = "character.id")
    CharacterClassResponse toResponse(CharacterClassEntity entity);

    @Mapping(target = "id",ignore = true)
    @Mapping(target = "character",ignore = true)
    CharacterClassEntity toEntity(CharacterClassCreateRequest request);

    @Mapping(target = "id",ignore = true)
    @Mapping(target = "character",ignore = true)
    void updateEntity(CharacterClassUpdateRequest request, @MappingTarget CharacterClassEntity entity);

}
