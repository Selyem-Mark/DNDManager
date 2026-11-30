package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import hu.unideb.inf.DNDManager.service.dto.LocationCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.LocationResponse;
import hu.unideb.inf.DNDManager.service.dto.LocationUpdateRequest;
import org.mapstruct.*;

@Mapper(componentModel = "spring",unmappedTargetPolicy = ReportingPolicy.ERROR,nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE)
public interface LocationMapper {
    @Mapping(target = "user",source = "user.id")
    LocationResponse toResponse(LocationEntity entity);

    @Mapping(target = "id",ignore = true)
    @Mapping(target = "user",ignore = true)
    LocationEntity toEntity(LocationCreateRequest request);

    @Mapping(target = "id",ignore = true)
    @Mapping(target = "user",ignore = true)
    void updateEntity(LocationUpdateRequest request, @MappingTarget LocationEntity entity);
}
