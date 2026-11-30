package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.CampCharacterEntity;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterUpdateRequest;
import org.mapstruct.*;

@Mapper(componentModel = "spring",unmappedTargetPolicy = ReportingPolicy.ERROR,nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface CampCharacterMapper {
    @Mapping(target = "camp", source = "camp.id")
    @Mapping(target = "character", source = "character.id")
    CampCharacterResponse toResponse(CampCharacterEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "camp", ignore = true)
    @Mapping(target = "character", ignore = true)
    CampCharacterEntity toEntity(CampCharacterCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "camp", ignore = true)
    @Mapping(target = "character", ignore = true)
    void updateEntity(CampCharacterUpdateRequest request, @MappingTarget CampCharacterEntity entity);
}
