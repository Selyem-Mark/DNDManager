package hu.unideb.inf.DNDManager.data.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "CampCharacter")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class MonsterEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "tamplate")
    private Boolean isTamplate =false;

    @Column(name = "name",nullable = false, length = 100)
    private String name;
    @Column(name = "type")
    private String type;
    @Column(name = "maxHp")
    private Integer maxHp;
    @Column(name = "ac")
    private Integer ac;
    @Column(name = "desc")
    private String desc;
    @Column(name = "dmNote")
    private String dmNote;
    @Column(name = "dl")
    private Integer dl;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "userId")
    private UserEntity userId;
}
