package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.CampEntity;
import hu.unideb.inf.DNDManager.service.dto.CampCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampResponse;
import hu.unideb.inf.DNDManager.service.dto.CampUpdateRequest;
import org.mapstruct.*;

@Mapper(componentModel = "spring",unmappedTargetPolicy = ReportingPolicy.ERROR,nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface CampMapper {
    @Mapping(target = "currentLocation", source = "currentLocation.id")
    @Mapping(target = "dm", source = "dm.id")
    CampResponse toResponse(CampEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "currentLocation", ignore = true)
    @Mapping(target = "dm", ignore = true)
    @Mapping(target = "campCharacters", ignore = true)
    @Mapping(target = "campMonsters", ignore = true)
    CampEntity toEntity(CampCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "currentLocation", ignore = true)
    @Mapping(target = "dm", ignore = true)
    @Mapping(target = "campCharacters", ignore = true)
    @Mapping(target = "campMonsters", ignore = true)
    void updateEntity(CampUpdateRequest request, @MappingTarget CampEntity entity);

}
