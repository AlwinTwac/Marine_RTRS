#!/bin/bash

# SSL Certificate Generation Script for MERS
# This script generates self-signed SSL certificates for development/testing

set -e

SSL_DIR="../ssl"
CERT_FILE="mers.crt"
KEY_FILE="mers.key"
CSR_FILE="mers.csr"
CONFIG_FILE="ssl.conf"

# Create SSL directory
mkdir -p "$SSL_DIR"

echo "Generating SSL certificates for MERS..."

# Create OpenSSL configuration file
cat > "$SSL_DIR/$CONFIG_FILE" << EOF
[req]
default_bits = 2048
prompt = no
default_md = sha256
distinguished_name = dn
req_extensions = v3_req

[dn]
C=US
ST=State
L=City
O=Maritime Emergency Response System
OU=IT Department
CN=localhost

[v3_req]
basicConstraints = CA:FALSE
keyUsage = nonRepudiation, digitalSignature, keyEncipherment
subjectAltName = @alt_names

[alt_names]
DNS.1 = localhost
DNS.2 = mers.local
DNS.3 = *.mers.local
IP.1 = 127.0.0.1
IP.2 = ::1
EOF

# Generate private key
echo "Generating private key..."
openssl genrsa -out "$SSL_DIR/$KEY_FILE" 2048

# Generate certificate signing request
echo "Generating certificate signing request..."
openssl req -new -key "$SSL_DIR/$KEY_FILE" -out "$SSL_DIR/$CSR_FILE" -config "$SSL_DIR/$CONFIG_FILE"

# Generate self-signed certificate
echo "Generating self-signed certificate..."
openssl x509 -req -in "$SSL_DIR/$CSR_FILE" -signkey "$SSL_DIR/$KEY_FILE" -out "$SSL_DIR/$CERT_FILE" -days 365 -extensions v3_req -extfile "$SSL_DIR/$CONFIG_FILE"

# Set proper permissions
chmod 600 "$SSL_DIR/$KEY_FILE"
chmod 644 "$SSL_DIR/$CERT_FILE"

# Clean up CSR file
rm "$SSL_DIR/$CSR_FILE"

echo "SSL certificates generated successfully!"
echo "Certificate: $SSL_DIR/$CERT_FILE"
echo "Private Key: $SSL_DIR/$KEY_FILE"
echo ""
echo "Certificate details:"
openssl x509 -in "$SSL_DIR/$CERT_FILE" -text -noout | grep -A 2 "Subject:"
openssl x509 -in "$SSL_DIR/$CERT_FILE" -text -noout | grep -A 5 "Subject Alternative Name:"

echo ""
echo "Note: This is a self-signed certificate for development/testing only."
echo "For production, use certificates from a trusted Certificate Authority."
