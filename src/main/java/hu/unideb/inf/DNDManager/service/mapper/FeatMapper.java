package hu.unideb.inf.DNDManager.service.mapper;

import hu.unideb.inf.DNDManager.data.entity.FeatBonusEntity;
import hu.unideb.inf.DNDManager.data.entity.FeatEntity;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.service.dto.FeatBonusResponse;
import hu.unideb.inf.DNDManager.service.dto.FeatCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.FeatResponse;
import hu.unideb.inf.DNDManager.service.dto.FeatUpdateRequest;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import org.mapstruct.MappingTarget;
import org.mapstruct.NullValuePropertyMappingStrategy;
import org.mapstruct.ReportingPolicy;

import java.util.List;

@Mapper(
        componentModel = "spring",
        unmappedTargetPolicy = ReportingPolicy.ERROR,
        nullValuePropertyMappingStrategy = NullValuePropertyMappingStrategy.IGNORE
)
public interface FeatMapper {

    default Long map(UserEntity user) {
        return user != null ? user.getId() : null;
    }
    FeatResponse toResponse(FeatEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "bonuses", ignore = true)
    @Mapping(target = "user", ignore = true)
    FeatEntity toEntity(FeatCreateRequest request);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "bonuses", ignore = true)
    @Mapping(target = "user", ignore = true)
    void updateEntity(FeatUpdateRequest request, @MappingTarget FeatEntity entity);

    @Mapping(target = "id", ignore = true)
    @Mapping(target = "feat", ignore = true)
    FeatBonusEntity toBonusEntity(FeatBonusResponse dto);

    FeatBonusResponse toBonusResponse(FeatBonusEntity bonus);

    List<FeatBonusResponse> toBonusResponseList(List<FeatBonusEntity> bonuses);
}