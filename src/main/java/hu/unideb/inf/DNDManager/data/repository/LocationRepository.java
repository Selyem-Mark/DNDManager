package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface LocationRepository extends JpaRepository<LocationEntity, Long> {
    List<LocationEntity> findByIsTemplateTrue();
    List<LocationEntity> findByUserId_Id(Long user);
    Page<LocationEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);
    void deleteAllByIsTemplateFalse();

}
