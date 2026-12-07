package hu.unideb.inf.DNDManager.controller;

import hu.unideb.inf.DNDManager.service.FeatCrudService;
import hu.unideb.inf.DNDManager.service.dto.FeatCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.FeatResponse;
import hu.unideb.inf.DNDManager.service.dto.FeatUpdateRequest;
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
@RequestMapping("/api/feats")
@RequiredArgsConstructor
public class FeatCrudController {

    private final FeatCrudService featCrudService;

    @PostMapping
    public ResponseEntity<FeatResponse> create(@Valid @RequestBody FeatCreateRequest request) {
        FeatResponse created = featCrudService.save(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<FeatResponse> update(
            @PathVariable Long id,
            @Valid @RequestBody FeatUpdateRequest request
    ) {
        return ResponseEntity.ok(featCrudService.update(id, request));
    }

    @GetMapping("/templates")
    public ResponseEntity<List<FeatResponse>> getTemplates() {
        return ResponseEntity.ok(featCrudService.findAllTemplates());
    }

    @GetMapping("/{id}")
    public ResponseEntity<FeatResponse> getById(@PathVariable Long id) {
        return ResponseEntity.ok(featCrudService.findById(id));
    }

    @GetMapping
    public ResponseEntity<Page<FeatResponse>> getAll(
            @RequestParam(required = false) String name,
            @PageableDefault(size = 20, sort = "id") Pageable pageable
    ) {
        return ResponseEntity.ok(featCrudService.findAll(name, pageable));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteById(@PathVariable Long id) {
        featCrudService.deleteById(id);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping
    public ResponseEntity<Void> deleteAll() {
        featCrudService.deleteAll();
        return ResponseEntity.noContent().build();
    }
}