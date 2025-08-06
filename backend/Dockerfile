FROM rocker/r-ver:4.3.1

# Instalar Node.js 22 + npm
RUN apt-get update && apt-get install -y curl gnupg && \
    curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && \
    apt-get install -y nodejs

# Instalar paquetes del sistema necesarios para R y gráficos 3D (ecr)
RUN apt-get update && apt-get install -y \
    libcurl4-openssl-dev \
    libssl-dev \
    libxml2-dev \
    libgit2-dev \
    libharfbuzz-dev \
    libfribidi-dev \
    libfreetype6-dev \
    libpng-dev \
    libjpeg-dev \
    libtiff5-dev \
    libglpk-dev \
    libudunits2-dev \
    libgl1-mesa-dev \
    libfontconfig1-dev \
    libx11-dev \
    libxt-dev \
    libxext-dev \
    libcairo2-dev \
    librsvg2-dev \
    libjpeg-dev \
    libtiff-dev \
    zlib1g-dev \
    make \
    g++ \
    pandoc \
    x11-common \
    tcl-dev \
    tk-dev \
    libtcl8.6 \
    libtk8.6

# Instalar dependencias específicas de ecr primero
RUN Rscript -e "install.packages(c('plot3D', 'plot3Drgl', 'kableExtra'), repos='https://cloud.r-project.org')"

# Instalar tidyverse y ecr con dependencias ya resueltas
RUN Rscript -e "install.packages(c('ragg', 'ggforce'), repos='https://cloud.r-project.org')"
RUN Rscript -e "install.packages(c('tidyverse', 'knitr', 'igraph', 'ggraph', 'readxl', 'openxlsx', 'ecr'), repos='https://cloud.r-project.org')"

# Crear carpeta de trabajo
WORKDIR /app

# Copiar dependencias y código
COPY package*.json ./
RUN npm install

COPY . .

EXPOSE 3001

CMD ["node", "server.js"]
