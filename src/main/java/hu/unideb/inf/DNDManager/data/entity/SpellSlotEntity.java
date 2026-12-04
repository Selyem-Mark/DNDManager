package hu.unideb.inf.DNDManager.data.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Table(name = "spell_slot")
@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SpellSlotEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "character_id", nullable = false)
    private CharacterEntity character;

    @Column(name = "spell_level", nullable = false)
    private Integer level;

    @Column(name = "max_slots", nullable = false)
    private Integer max;

    @Column(name = "used_slots", nullable = false)
    private Integer used = 0;
}
