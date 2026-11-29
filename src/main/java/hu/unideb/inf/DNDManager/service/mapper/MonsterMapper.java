package hu.unideb.inf.DNDManager.service.mapper;

import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface MonsterMapper {
    @Mapping(target = "id",ignore = true)
    @Mapping(target = "userId",ignore = true)

}
