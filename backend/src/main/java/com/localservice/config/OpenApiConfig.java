package com.localservice.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI localServiceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("LocalService Marketplace API")
                        .description("Enterprise REST API for Customer, Provider, and Admin operations")
                        .version("1.0.0")
                        .contact(new Contact()
                                .name("LocalService Engineering")
                                .email("support@localservice.com")));
    }
}
