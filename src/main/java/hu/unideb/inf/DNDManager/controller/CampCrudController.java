package hu.unideb.inf.DNDManager.controller;

import hu.unideb.inf.DNDManager.service.CampCrudService;
import hu.unideb.inf.DNDManager.service.dto.CampCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampResponse;
import hu.unideb.inf.DNDManager.service.dto.CampUpdateRequest;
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
@RequestMapping("/api/camps")
@RequiredArgsConstructor
public class CampCrudController {
    private final CampCrudService campService;

    @PostMapping
    public ResponseEntity<CampResponse> save(@Valid @RequestBody CampCreateRequest request) {
        CampResponse response = campService.save(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping
    public Page<CampResponse> findAll(
            @RequestParam(required = false) @Size(max = 100) String name,
            @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return campService.findAll(name, pageable);
    }

    @GetMapping("/{id}")
    public CampResponse findById(@PathVariable @Positive Long id) {
        return campService.findById(id);
    }

    @PutMapping("/{id}")
    public CampResponse update(@PathVariable @Positive Long id,
                               @Valid @RequestBody CampUpdateRequest request) {
        return campService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteById(@PathVariable @Positive Long id) {
        campService.deleteById(id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll() {
        campService.deleteAll();
    }
}
