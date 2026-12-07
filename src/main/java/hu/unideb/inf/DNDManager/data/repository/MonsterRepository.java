package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.MonsterEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface MonsterRepository extends JpaRepository<MonsterEntity, Long> {
    boolean existsByNameIgnoreCase(String name);

    List<MonsterEntity> findByIsTemplateTrue();

    List<MonsterEntity> findByIsTemplateTrueOrderByNameAsc();

    List<MonsterEntity> findByUserId(Long user);

    Page<MonsterEntity> findAllByIsTemplateFalseAndUser_Id(Long userId, Pageable pageable);

    Page<MonsterEntity> findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCase(
            Long userId,
            String name,
            Pageable pageable
    );

    Page<MonsterEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);

    void deleteAllByIsTemplateFalse();
    @Modifying
    @Query(value = "DELETE FROM camp_monster WHERE monster IN (SELECT id FROM monster WHERE owner = :userId)", nativeQuery = true)
    void deleteCampMonstersByMonsterOwnerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM monster WHERE owner = :userId", nativeQuery = true)
    void deleteMonstersByOwnerId(@Param("userId") Long userId);
}