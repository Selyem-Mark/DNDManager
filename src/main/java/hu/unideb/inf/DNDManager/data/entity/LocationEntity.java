package hu.unideb.inf.DNDManager.data.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "Location")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class LocationEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "isTemplate", nullable = false)
    private Boolean isTemplate =false;

    @Column(name = "name", nullable = false)
    private String name;
    @Column(name = "type")
    private String type;
    @Column(name = "desc")
    private String desc;
    @Column(name = "dmNote")
    private String dmNote;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner",nullable = false)
    private UserEntity user;
}
