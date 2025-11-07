package com.mers;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * Maritime Emergency Response System - Java Microservices
 * Main application class for real-time tracking and notification services
 */
@SpringBootApplication
@EnableAsync
@EnableScheduling
public class MersApplication {

    public static void main(String[] args) {
        SpringApplication.run(MersApplication.class, args);
    }
}
