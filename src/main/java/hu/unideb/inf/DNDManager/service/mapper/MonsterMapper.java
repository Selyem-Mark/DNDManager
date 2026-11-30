package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.MonsterEntity;
import hu.unideb.inf.DNDManager.service.dto.MonsterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.MonsterResponse;
import hu.unideb.inf.DNDManager.service.dto.MonsterUpdateRequest;
import org.mapstruct.*;

@Mapper(componentModel = "spring",unmappedTargetPolicy = ReportingPolicy.ERROR,nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface MonsterMapper {
    @Mapping(target = "user", source = "user.id")
    MonsterResponse toResponse(MonsterEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "user", ignore = true)
    MonsterEntity toEntity(MonsterCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "user", ignore = true)
    void updateEntity(MonsterUpdateRequest request, @MappingTarget MonsterEntity entity);

}
