package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.SpellEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SpellRepository extends JpaRepository<SpellEntity, Long> {
    boolean existsByNameIgnoreCase(String name);
    Page<SpellEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);
    Page<SpellEntity> findAllBySpellLevel(Integer spellLevel, Pageable pageable);
    Page<SpellEntity> findAllByNameContainingIgnoreCaseAndSpellLevel(
            String name,
            Integer spellLevel,
            Pageable pageable
    );
}