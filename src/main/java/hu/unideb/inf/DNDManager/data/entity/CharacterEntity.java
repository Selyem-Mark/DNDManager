package hu.unideb.inf.DNDManager.data.entity;


import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

@Entity
@Table(name = "Characters")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class CharacterEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "player", nullable = false)
    private UserEntity user;
    @Column(name = "name",length = 100,nullable = false)
    private String name;
    @Column(name = "race",length = 100)
    private String race;
    @Column(name = "lvl")
    private Integer lvl = 1;
    @Column(name = "str")
    private Integer str;
    @Column(name = "dex")
    private Integer dex;
    @Column(name = "con")
    private Integer con;
    @Column(name = "inte")
    private Integer inte;
    @Column(name = "wis")
    private Integer wis;
    @Column(name = "cha")
    private Integer cha;
    @Column(name = "backGround",length = 1000)
    private String backGround;
    @Column(name = "desc",length = 1000)
    private String desc;
    @OneToMany(mappedBy = "character", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CharacterClassEntity> classes = new ArrayList<>();
    @OneToMany(mappedBy = "character", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<SpellSlotEntity> spellSlots = new ArrayList<>();
    @ManyToMany
    @JoinTable(
            name = "character_feats",
            joinColumns = @JoinColumn(name = "character_id"),
            inverseJoinColumns = @JoinColumn(name = "feat_id")
    )
    private Set<FeatEntity> feats = new LinkedHashSet<>();

    @ManyToMany
    @JoinTable(
            name = "character_spells",
            joinColumns = @JoinColumn(name = "character_id"),
            inverseJoinColumns = @JoinColumn(name = "spell_id")
    )
    private Set<SpellEntity> spells = new LinkedHashSet<>();
    @Column(name = "currentHp")
    private Integer currentHp;
    @Column(name = "maxHp")
    private Integer maxHp;
    @Column(name = "ac")
    private Integer ac;

}
