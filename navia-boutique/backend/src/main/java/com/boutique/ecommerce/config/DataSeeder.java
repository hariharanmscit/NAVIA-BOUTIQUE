package com.boutique.ecommerce.config;

import com.boutique.ecommerce.entity.Category;
import com.boutique.ecommerce.entity.Product;
import com.boutique.ecommerce.entity.Profile;
import com.boutique.ecommerce.repository.CategoryRepository;
import com.boutique.ecommerce.repository.ProductRepository;
import com.boutique.ecommerce.repository.ProfileRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.io.InputStream;
import java.math.BigDecimal;
import java.util.*;

/**
 * Loads the Navia Boutique sample catalogue (seed/catalog.json) on startup.
 * Idempotent: categories and products are matched by slug and only inserted
 * when missing, so admin edits are never overwritten.
 * Disable with APP_SEED_ENABLED=false.
 */
@Component
public class DataSeeder implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataSeeder.class);

    private final CategoryRepository categories;
    private final ProductRepository products;
    private final ProfileRepository profiles;
    private final PasswordEncoder passwordEncoder;
    private final ObjectMapper objectMapper;

    @Value("${app.seed.enabled:true}")
    private boolean enabled;

    @Value("${app.seed.admin-email:}")
    private String adminEmail;

    @Value("${app.seed.admin-password:}")
    private String adminPassword;

    public DataSeeder(CategoryRepository categories, ProductRepository products, ProfileRepository profiles,
                      PasswordEncoder passwordEncoder, ObjectMapper objectMapper) {
        this.categories = categories;
        this.products = products;
        this.profiles = profiles;
        this.passwordEncoder = passwordEncoder;
        this.objectMapper = objectMapper;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) throws Exception {
        if (!enabled) return;
        seedAdmin();
        ClassPathResource resource = new ClassPathResource("seed/catalog.json");
        if (!resource.exists()) {
            log.warn("seed/catalog.json not found - skipping sample catalogue");
            return;
        }
        JsonNode root;
        try (InputStream in = resource.getInputStream()) {
            root = objectMapper.readTree(in);
        }

        Map<String, Category> bySlug = new HashMap<>();
        categories.findAll().forEach(c -> bySlug.put(c.getSlug(), c));
        int newCategories = 0;
        for (JsonNode c : root.path("categories")) {
            String slug = c.path("slug").asText();
            if (bySlug.containsKey(slug)) continue;
            Category category = Category.builder()
                    .name(c.path("name").asText())
                    .slug(slug)
                    .description(c.path("description").asText(null))
                    .imageUrl(c.path("imageUrl").asText(null))
                    .displayOrder(c.path("displayOrder").asInt(0))
                    .build();
            bySlug.put(slug, categories.save(category));
            newCategories++;
        }

        int newProducts = 0;
        for (JsonNode p : root.path("products")) {
            String slug = p.path("slug").asText();
            String sku = p.path("sku").asText(null);
            if (products.existsBySlug(slug) || (sku != null && products.existsBySkuIgnoreCase(sku))) continue;
            Product product = Product.builder()
                    .category(bySlug.get(p.path("category").asText()))
                    .name(p.path("name").asText())
                    .slug(slug)
                    .sku(sku)
                    .description(p.path("description").asText(null))
                    .price(new BigDecimal(p.path("price").asText("0")))
                    .originalPrice(p.hasNonNull("originalPrice") ? new BigDecimal(p.path("originalPrice").asText()) : null)
                    .stockQuantity(p.path("stockQuantity").asInt(0))
                    .imageUrl(p.path("imageUrl").asText(null))
                    .galleryUrls(join(p.path("galleryUrls"), "\n"))
                    .sizes(join(p.path("sizes"), ","))
                    .color(p.path("color").asText(null))
                    .fabric(p.path("fabric").asText(null))
                    .tags(join(p.path("tags"), ","))
                    .isActive(true)
                    .isFeatured(p.path("featured").asBoolean(false))
                    .build();
            products.save(product);
            newProducts++;
        }
        if (newCategories + newProducts > 0) {
            log.info("Sample catalogue loaded: {} categories, {} products", newCategories, newProducts);
        }
    }

    private void seedAdmin() {
        if (adminEmail == null || adminEmail.isBlank() || adminPassword == null || adminPassword.isBlank()) return;
        String email = adminEmail.trim().toLowerCase(Locale.ROOT);
        if (profiles.existsByEmailIgnoreCase(email)) return;
        profiles.save(Profile.builder()
                .id(UUID.randomUUID())
                .email(email)
                .passwordHash(passwordEncoder.encode(adminPassword))
                .fullName("Navia Admin")
                .role("admin")
                .build());
        log.warn("Created admin account {} - change its password (APP_ADMIN_PASSWORD) before sharing this server.", email);
    }

    private static String join(JsonNode array, String sep) {
        if (array == null || !array.isArray() || array.isEmpty()) return null;
        List<String> values = new ArrayList<>();
        array.forEach(v -> values.add(v.asText()));
        return String.join(sep, values);
    }
}
