package hu.unideb.inf.DNDManager.data.entity;


import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "Camp", uniqueConstraints = {@UniqueConstraint(name = "name",columnNames = "name")})
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class CampEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", nullable = false, length = 100)
    private String name;
    @Column(name = "setting",length = 300)
    private String setting;
    @Column(name = "desc",length = 2000)
    private String desc;
    @Column(name = "status",length = 100)
    private String status;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "locId")
    private LocationEntity currentLocation;
    @Column(name = "sessionNumber", length = 100)
    private int sessionNumber;
    @Column(name = "campStart", length = 100)
    private LocalDate campStart;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "dm")
    private UserEntity dm;
    @Column(name = "dmnote", length = 100)
    private String dmNote;
    @OneToMany(mappedBy = "camp", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CampCharacterEntity> campCharacters = new ArrayList<>();

    @OneToMany(mappedBy = "camp", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<CampMonsterEntity> campMonsters = new ArrayList<>();

}
