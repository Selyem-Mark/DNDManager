package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import hu.unideb.inf.DNDManager.service.dto.LocationCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.LocationResponse;
import hu.unideb.inf.DNDManager.service.dto.LocationUpdateRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;

@Mapper(componentModel = "spring")
public interface LocationMapper {
    @Mapping(target = "userId",source = "userId.id")
    LocationResponse toResponse(LocationEntity entity);

    @Mapping(target = "id",ignore = true)
    @Mapping(target = "userId",ignore = true)
    LocationEntity toEntity(LocationCreateRequest request);

    @Mapping(target = "id",ignore = true)
    @Mapping(target = "userId",ignore = true)
    void updateEntity(LocationUpdateRequest request, @MappingTarget LocationEntity entity);
}
