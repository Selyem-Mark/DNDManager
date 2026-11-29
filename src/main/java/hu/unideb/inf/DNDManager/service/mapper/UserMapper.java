package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.service.dto.UserCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.UserResponse;
import hu.unideb.inf.DNDManager.service.dto.UserUpdateRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(componentModel = "spring",unmappedTargetPolicy = ReportingPolicy.ERROR)
public interface UserMapper {
    UserResponse toResponse(UserEntity userEntity);

    List<UserResponse> toResponseList(List<UserEntity> entities);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "type", ignore = true)
    UserEntity toEntity(UserCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "password", ignore = true)
    @Mapping(target = "type", ignore = true)
    void updateEntity(UserUpdateRequest request, @MappingTarget UserEntity entity);
}
