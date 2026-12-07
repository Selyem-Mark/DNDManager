package hu.unideb.inf.DNDManager.controller;

import hu.unideb.inf.DNDManager.service.SpellCrudService;
import hu.unideb.inf.DNDManager.service.dto.SpellCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.SpellResponse;
import hu.unideb.inf.DNDManager.service.dto.SpellUpdateRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/spells")
@RequiredArgsConstructor
public class SpellCrudController {

    private final SpellCrudService spellCrudService;

    @PostMapping
    public ResponseEntity<SpellResponse> create(@Valid @RequestBody SpellCreateRequest request) {
        SpellResponse created = spellCrudService.save(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<SpellResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody SpellUpdateRequest request
    ) {
        return ResponseEntity.ok(spellCrudService.update(id, request));
    }

    @GetMapping("/templates")
    public ResponseEntity<List<SpellResponse>> getTemplates() {
        return ResponseEntity.ok(spellCrudService.findAllTemplates());
    }

    @GetMapping("/{id}")
    public ResponseEntity<SpellResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(spellCrudService.findById(id));
    }

    @GetMapping
    public ResponseEntity<Page<SpellResponse>> getAll(
            @RequestParam(required = false) String name,
            @RequestParam(required = false) Integer spellLevel,
            @PageableDefault(size = 20, sort = "id") Pageable pageable
    ) {
        return ResponseEntity.ok(spellCrudService.findAll(name, spellLevel, pageable));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteById(@PathVariable Long id) {
        spellCrudService.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> deleteAll() {
        spellCrudService.deleteAll();
        return ResponseEntity.noContent().build();
    }
}