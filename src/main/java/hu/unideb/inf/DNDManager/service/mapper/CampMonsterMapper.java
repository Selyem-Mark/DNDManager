package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.CampMonsterEntity;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterResponse;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterUpdateRequest;
import org.mapstruct.*;

@Mapper(componentModel = "spring",unmappedTargetPolicy = ReportingPolicy.ERROR,nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface CampMonsterMapper {
    @Mapping(target = "camp", source = "camp.id")
    @Mapping(target = "monster", source = "monster.id")
    CampMonsterResponse toResponse(CampMonsterEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "camp", ignore = true)
    @Mapping(target = "monster", ignore = true)
    CampMonsterEntity toEntity(CampMonsterCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "camp", ignore = true)
    @Mapping(target = "monster", ignore = true)
    void updateEntity(CampMonsterUpdateRequest request, @MappingTarget CampMonsterEntity entity);

}
