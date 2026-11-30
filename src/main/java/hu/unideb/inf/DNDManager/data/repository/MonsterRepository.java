package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import hu.unideb.inf.DNDManager.data.entity.MonsterEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MonsterRepository extends JpaRepository<MonsterEntity, Long> {
    List<MonsterEntity> findByIsTemplateTrue();
    List<MonsterEntity> findByUserId_Id(Long userId);
    Page<MonsterEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);
    void deleteAllByIsTemplateFalse();
}
