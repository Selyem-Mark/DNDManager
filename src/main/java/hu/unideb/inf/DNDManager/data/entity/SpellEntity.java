package hu.unideb.inf.DNDManager.data.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "spells")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class SpellEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", length = 120, nullable = false)
    private String name;

    @Column(name = "isTemplate", nullable = false)
    private Boolean isTemplate =false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner",nullable = false)
    private UserEntity user;

    @Column(name = "spell_level", nullable = false)
    private Integer spellLevel = 0;

    @Column(name = "school", length = 60)
    private String school;

    @Column(name = "casting_time", length = 80)
    private String castingTime;

    @Column(name = "spell_range", length = 80)
    private String range;

    @Column(name = "duration", length = 80)
    private String duration;

    @Column(name = "attac_save")
    private String attacSave;

    @Column(name = "effect")
    private String effect;

    @Column(name = "classes", length = 255)
    private String classes;

    @Column(name = "description", length = 4000)
    private String description;
}