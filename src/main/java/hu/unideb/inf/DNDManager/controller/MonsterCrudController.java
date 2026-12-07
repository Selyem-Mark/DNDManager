package hu.unideb.inf.DNDManager.controller;

import hu.unideb.inf.DNDManager.service.MonsterCrudService;
import hu.unideb.inf.DNDManager.service.dto.MonsterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.MonsterResponse;
import hu.unideb.inf.DNDManager.service.dto.MonsterUpdateRequest;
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
import java.util.List;

@RestController
@RequestMapping("/api/monsters")
@RequiredArgsConstructor
public class MonsterCrudController {
    private final MonsterCrudService monsterService;

    @PostMapping
    public ResponseEntity<MonsterResponse> save(@Valid @RequestBody MonsterCreateRequest request) {
        MonsterResponse response = monsterService.save(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @PutMapping("/{id}")
    public MonsterResponse update(@PathVariable @Positive Long id,
                                  @Valid @RequestBody MonsterUpdateRequest request) {
        return monsterService.update(id, request);
    }

    @GetMapping("/templates")
    public ResponseEntity<List<MonsterResponse>> getTemplates() {
        return ResponseEntity.ok(monsterService.findAllTemplates());
    }

    @GetMapping("/{id}")
    public MonsterResponse findById(@PathVariable @Positive Long id) {
        return monsterService.findById(id);
    }

    @GetMapping
    public Page<MonsterResponse> findAll(
            @RequestParam(required = false) @Size(max = 100) String name,
            @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return monsterService.findAll(name, pageable);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteById(@PathVariable @Positive Long id) {
        monsterService.deleteById(id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll() {
        monsterService.deleteAll();
    }
}