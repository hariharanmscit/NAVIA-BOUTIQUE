package com.boutique.ecommerce.service;

import com.boutique.ecommerce.exception.BadRequestException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.*;
import java.util.Set;
import java.util.UUID;

@Service
public class StorageService {
    private static final Set<String> ALLOWED = Set.of("image/png", "image/jpeg", "image/webp", "image/gif");
    private final Path uploadDir;
    private final String publicBaseUrl;

    public StorageService(@Value("${app.upload-dir:uploads}") String uploadDir,
                          @Value("${app.public-base-url:http://localhost:5000}") String publicBaseUrl) {
        this.publicBaseUrl = publicBaseUrl;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    public String uploadProductImage(MultipartFile file) {
        if (file == null || file.isEmpty()) throw new BadRequestException("No file provided");
        if (file.getContentType() == null || !ALLOWED.contains(file.getContentType()))
            throw new BadRequestException("Only PNG, JPEG, WEBP and GIF images are allowed");
        String original = file.getOriginalFilename() == null ? "" : file.getOriginalFilename();
        String ext = original.contains(".") ? original.substring(original.lastIndexOf('.')).toLowerCase() : "";
        String filename = UUID.randomUUID() + ext;
        try {
            Files.createDirectories(uploadDir);
            Files.copy(file.getInputStream(), uploadDir.resolve(filename), StandardCopyOption.REPLACE_EXISTING);
        } catch (IOException ex) {
            throw new BadRequestException("Could not save uploaded image");
        }
        return publicBaseUrl.replaceAll("/$", "") + "/uploads/" + filename;
    }
}
