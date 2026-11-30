package hu.unideb.inf.DNDManager.controller;

import hu.unideb.inf.DNDManager.service.CampMonsterCrudService;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterResponse;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterUpdateRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;

@RestController
@RequestMapping("/api/camp-monsters")
@RequiredArgsConstructor
public class CampMonsterCrudController {private final CampMonsterCrudService campMonsterService;

    @PostMapping
    public ResponseEntity<CampMonsterResponse> save(@Valid @RequestBody CampMonsterCreateRequest request) {
        CampMonsterResponse response = campMonsterService.save(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping
    public Page<CampMonsterResponse> findAll(
            @RequestParam(required = false) @Size(max = 100) String name,
            @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return campMonsterService.findAll(name, pageable);
    }

    @GetMapping("/{id}")
    public CampMonsterResponse findById(@PathVariable @Positive Long id) {
        return campMonsterService.findById(id);
    }

    @PutMapping("/{id}")
    public CampMonsterResponse update(@PathVariable @Positive Long id,
                                      @Valid @RequestBody CampMonsterUpdateRequest request) {
        return campMonsterService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteById(@PathVariable @Positive Long id) {
        campMonsterService.deleteById(id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll() {
        campMonsterService.deleteAll();
    }
}
