FROM node:22

# Crear carpeta de trabajo
WORKDIR /app

# Copiar dependencias e instalar
COPY package*.json ./
RUN npm install

# Copiar el resto del código y construir la app
COPY . . 
RUN npm run build

# Instalar servidor estático
RUN npm install -g serve

# Servir la carpeta build con "serve"
CMD ["serve", "-s", "build", "-l", "3000"]
