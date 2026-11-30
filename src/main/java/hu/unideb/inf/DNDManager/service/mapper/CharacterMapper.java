package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.CharacterEntity;
import hu.unideb.inf.DNDManager.service.dto.CharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterUpdateRequest;
import org.mapstruct.*;

@Mapper(componentModel = "spring",unmappedTargetPolicy = ReportingPolicy.ERROR,nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface CharacterMapper {
    @Mapping(target = "user", source = "user.id")
    CharacterResponse toResponse(CharacterEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "user", ignore = true)
    @Mapping(target = "classes", ignore = true)
    CharacterEntity toEntity(CharacterCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "user", ignore = true)
    @Mapping(target = "classes", ignore = true)
    void updateEntity(CharacterUpdateRequest request, @MappingTarget CharacterEntity entity);

}
