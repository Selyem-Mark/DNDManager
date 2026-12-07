package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.SpellEntity;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.service.dto.SpellCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.SpellResponse;
import hu.unideb.inf.DNDManager.service.dto.SpellUpdateRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;
import org.mapstruct.ReportingPolicy;

@Mapper(
        componentModel = "spring",
        unmappedTargetPolicy = ReportingPolicy.ERROR,
        nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE
)
public interface SpellMapper {
    default Long map(UserEntity user) {
        return user != null ? user.getId() : null;
    }

    SpellResponse toResponse(SpellEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "user", ignore = true)
    SpellEntity toEntity(SpellCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "user", ignore = true)
    void updateEntity(SpellUpdateRequest request, @MappingTarget SpellEntity entity);
}