package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.SpellEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SpellRepository extends JpaRepository<SpellEntity, Long> {
    boolean existsByNameIgnoreCase(String name);

    List<SpellEntity> findByIsTemplateTrueOrderByNameAsc();

    Page<SpellEntity> findAllByIsTemplateFalseAndUser_Id(Long userId, Pageable pageable);

    Page<SpellEntity> findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCase(
            Long userId,
            String name,
            Pageable pageable
    );

    Page<SpellEntity> findAllByIsTemplateFalseAndUser_IdAndSpellLevel(
            Long userId,
            Integer spellLevel,
            Pageable pageable
    );

    Page<SpellEntity> findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCaseAndSpellLevel(
            Long userId,
            String name,
            Integer spellLevel,
            Pageable pageable
    );
    @Modifying
    @Query(value = "DELETE FROM character_spells WHERE spell_id IN (SELECT id FROM spells WHERE owner = :userId)", nativeQuery = true)
    void deleteCharacterSpellsBySpellOwnerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM spells WHERE owner = :userId", nativeQuery = true)
    void deleteSpellsByOwnerId(@Param("userId") Long userId);
}