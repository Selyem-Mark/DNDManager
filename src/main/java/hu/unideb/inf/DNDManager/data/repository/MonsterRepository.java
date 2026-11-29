package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.MonsterEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MonsterRepository extends JpaRepository<MonsterEntity, Long> {
    List<MonsterEntity> findByIsTemplateTrue();
    List<MonsterEntity> findByUserId_Id(Long userId);
}
