################ Paquetes ################
library(tidyverse)
library(knitr)
library(igraph)
library(ggraph)
library(readxl)
library(openxlsx)
library("ecr")

################ MATRIZ RELACIONES ################
create_relation <- function(g,cant_course){
  r_in <- matrix(0,nrow = cant_course,ncol = cant_course)
  r_out <- matrix(0,nrow = cant_course,ncol = cant_course)
  r_all <- matrix(0,nrow = cant_course,ncol = cant_course)
  r_alone <- matrix(0,ncol = cant_course)
  for (i in 1:cant_course) {
    aux_in <- all_shortest_paths(
      g,
      from = i,
      mode = "in",
      weights = NULL
    )
    aux_out <- all_shortest_paths(
      g,
      from = i,
      mode = "out",
      weights = NULL
    )
    aux_all <- all_shortest_paths(
      g,
      from = i,
      mode = "all",
      weights = NULL
    )
    r_in[i,] <- aux_in$nrgeo
    r_out[i,] <- aux_out$nrgeo
    r_all[i,] <- aux_all$nrgeo
  }
  for (i in 1:cant_course) {
    count <- 0
    for (j in 1:cant_course) {
      if(r_all[i,j] > 0){
        count <- count+1
      }
    }
    if(count == 1){
      r_alone[i] <- 1
    }
  }
  relation <- list("In" = r_in, "Out" = r_out, "Alone" = r_alone)
  return(relation)
}

create_alone<-function(data,relation){
  pendientes <- numeric()
  count <- 0
  sum<- 0
  for (i in 1:length(relation$Alone)) {
    if(relation$Alone[i] > 0){
      sum <- sum + 1
      pendientes <- c(pendientes,i)
    }
  }
  if(sum == 0){
    return(NULL)
  } else {
    alone <- numeric()
    while (!(is_empty(pendientes))){
      count <- count +1
      aux <- 0
      aux_pos <- 0
      for(i in 1:length(pendientes)){
        if(data$credit[pendientes[i]] > aux){
          aux <- data$credit[pendientes[i]]
          aux_pos <- i
        }
      }
      alone <- c(alone, pendientes[aux_pos])
      pendientes <- pendientes[-aux_pos]
    }
  }
  return(alone)
}

################ DEPENDENCIAS ################ 
validate_list <- function(list){
  for (i in list) {
    if(i == 0){
      return(TRUE)
    }
  }
  return(FALSE)
}

create_critical_paths <- function(m, cant_course){
  list <- matrix(0,ncol = cant_course)
  aux <- 1
  val <- 0
  for (i in 1:cant_course) {
    for (j in 1:cant_course) {
      if(m[i,j] > 0){
        val <- val + 1
      }
    }
    if(val == 1){
      list[i] <- aux
    }
    val <- 0
  }
  while (validate_list(list)) {
    aux <- aux + 1
    l_aux <- matrix(0,ncol = cant_course)
    for (i in 1:cant_course) {
      val <- 1
      for (j in 1:cant_course) {
        if(m[i,j] > 0){
          if(i != j){
            if(list[j] == 0){
              val <- 0         
            }      
          }
        }
      }
      if(val == 1 && list[i] == 0){
        l_aux[i] <- aux
      }
    }
    for (i in 1:cant_course) {
      if(l_aux[i] > 0){
        list[i] <- l_aux[i]
      }
    }
  }
return(list)
}

################ SOLUCION INICIAL ################
select_pos <- function(balance,minmax){
  pos <- 1
  valor_b <- balance[1]
  valor_m <- minmax[1]
  if(length(balance) > 1){
    for(i in 1:length(balance)){
      if(valor_b == balance[i]){
        if(valor_m > minmax[i]){
          valor_b <- balance[i]
          valor_m <- minmax[i]
          pos <- i
        }
      }
      if(valor_b < balance[i]){
        valor_b <- balance[i]
        valor_m <- minmax[i]
        pos <- i
      }
    }
  }
  return(pos)
}

get_pos_high<-function(list){
  sol <- 1
  for (i in 1:length(list)) {
    if(list[i] >= list[sol]){
      sol <- i
    }
  }
  return(sol)
}

delete_by_pos<-function(list, pos, data){
  if(is.null(list)){
    return(list)
  }
  del <- data$courses[pos]
  for (i in 1:length(list)) {
    if(list[i] == del){
      list <- list[-i]
      return(list)
    }
  }
}

pos_by_name <- function(list, name) {
  for (i in 1:length(list)) {
    if (list[i] == name) {
      return(i)
    }
  }
  return(NA)
}

create_sol<-function(data, paths, period, relations, alone, fixed_courses = NULL){
  # Periodos asignados a cada curso
  periods <- matrix(0,ncol = length(paths))
  # Carga académica por periodo
  carga <- matrix(0,ncol = period)
  # Cursos pendientes de asignar
  pendientes <- data$courses
  # Índices de cursos fijos
  fijos <- fixed_courses[!is.na(fixed_courses$period), ]
  fixed_indices <- which(data$courses %in% fijos$course)
  
  # Asigna los cursos fijos a sus periodos correspondientes
  if (!is.null(fixed_courses)) {
    for (i in 1:nrow(fixed_courses)) {
      curso <- fixed_courses$course[i]
      periodo_fijo <- fixed_courses$period[i]
      # Obtiene la posición del curso en la lista de cursos
      pos <- pos_by_name(data$courses, curso)
      
      if (!is.na(periodo_fijo)) {
        # Asigna el periodo fijo al curso
        periods[pos] <- periodo_fijo
        carga[periodo_fijo] <- carga[periodo_fijo] + data$credit[pos]
        # Elimina el curso de la lista de pendientes
        pendientes <- pendientes[pendientes != curso]
      } 
    }
  }

  # Comienza la asignación con el curso más alto en la ruta crítica
  pos_course <- get_pos_high(paths)

  # Si es un curso fijo, simplemente salta esta asignación
  if (!(pos_course %in% fixed_indices)) {
    pos_period <- sample(paths[pos_course]:period, 1, replace = FALSE)
    periods[pos_course] <- pos_period
    carga[pos_period] <- carga[pos_period] + data$credit[pos_course]
    pendientes <- pendientes[pendientes != data$courses[pos_course]]
  }
  
  # Asigna los cursos restantes
  while (!(is_empty(pendientes))) {
    new_pos_course <- sample(1:length(pendientes),1,replace=F)
    new_course <- pendientes[new_pos_course]
    l_aux <- list(new_course)
    l <- list(new_course)

    # Busca los prerrequisitos del curso seleccionado
    while (!(is_empty(l))) {
      for (i in 1:length(relations$prerequisite)) {
        if(relations$prerequisite[i] == l[1]){
          aux <- relations$course[i]
          pos_aux <- pos_by_name(data$courses, aux)
          if(periods[pos_aux] == 0 && !(pos_aux %in% fixed_indices)){
            for (j in l_aux) {
              if(j == aux){
                l_aux <- delete_by_pos(l_aux, pos_aux, data)
              }
            }
            l_aux[length(l_aux) + 1] <- aux
            l[length(l) + 1] <- aux
          }
        }
      }
      l <- l[-1]
    }

    # Asigna los prerrequisitos encontrados al periodo correspondiente
    while (!(is_empty(l_aux))) {
      new_course <- l_aux[length(l_aux)]
      check <- TRUE
      pos_place <- 0
      pos_place <- paths[pos_by_name(data$courses, new_course)]

      # Determina el periodo de asignación considerando los prerrequisitos
      for (i in 1:length(relations$prerequisite)) {
        if(relations$prerequisite[i] == l_aux[length(l_aux)]){
          aux <- relations$course[i]
          pos_aux <- pos_by_name(data$courses, aux)
          if(check){
            if(periods[pos_aux] > pos_place){
              pos_place <- periods[pos_aux]
            }
          } else {
            if(periods[pos_aux] < pos_place){
              pos_place <- periods[pos_aux]
            }
          }
          check <- FALSE
        }
      }
      if(check){
        pos_place <- period
      } else {
        pos_place <- pos_place - 1
      }

      # Asigna el curso a un periodo entre su ruta crítica y el máximo disponible
      pos_course <- pos_by_name(data$courses, new_course)
      # Obtener el mayor período entre los prerrequisitos ya asignados
      max_prereq <- 0
      for (i in 1:length(relations$prerequisite)) {
        if (relations$course[i] == new_course) {
          pos_pre <- pos_by_name(data$courses, relations$prerequisite[i])
          max_prereq <- max(max_prereq, periods[pos_pre])
        }
      }

      min_valid <- max(paths[pos_course], max_prereq + 1)
      max_valid <- max(min_valid, pos_place)

      # Asegura que el período está entre min_valid y max_valid
      if (min_valid >= max_valid) {
        pos_period <- min_valid
      }
      else {
        pos_period <- sample(min_valid:max_valid, 1)
      }
      periods[pos_course] <- pos_period
      carga[pos_period] <- carga[pos_period] + data$credit[pos_course]
      pendientes <- pendientes[pendientes != data$courses[pos_course]]
      last <- length(l_aux)
      l_aux <- l_aux[-last]
    }
  }

  # Asigna los cursos que no tienen prerrequisitos
  for (i in alone) {
    if (i %in% fixed_indices) next
    carga[periods[i]] <- carga[periods[i]] - data$credit[i]
  }
  for (i in alone) {
    if (i %in% fixed_indices) next
    aux <- carga[1]
    aux_pos <- 1
    for (j in 1:period) {
      if(j%%2 == 1){
        if(carga[j] < aux){
          aux <- carga[j]
          aux_pos <- j
        }
      }
    }
    for (j in 1:period) {
      if(j%%2 == 0){
        if(carga[j] < aux){
          aux <- carga[j]
          aux_pos <- j
        }
      }
    }
    carga[aux_pos] <- carga[aux_pos] + data$credit[i]
    periods[i] <- aux_pos
  }
  return(periods)
}

modify_sol <- function(sol, level, data, paths, period, relations, fixed_indices = c()) {
  periods <- sol
  pendientes <- list()
  
  # Paso 1: Identificar los cursos que están en periodos <= level y no son fijos
  for (i in 1:length(sol)) {
    if(periods[i] <= level && !(i %in% fixed_indices)){
      pendientes[length(pendientes) + 1] <- data$courses[i]
      periods[i] <- 0
    }
  }
   # Si no hay cursos por reubicar, se retorna la solución original
  if(is_empty(pendientes)){
    return(sol)
  }

  # Paso 2: Reasignación de los cursos pendientes
  while (!(is_empty(pendientes))) {
    # Selecciona aleatoriamente un curso pendiente
    new_pos_course <- sample(1:length(pendientes),1,replace=F)
    new_course <- pendientes[new_pos_course]
    l_aux <- new_course
    l <- new_course
    # Encuentra recursivamente todos los cursos que dependen de new_course
    while (!(is_empty(l))) {
      for (i in 1:length(relations$prerequisite)) {
        if(relations$prerequisite[i] == l[1]){
          aux <- relations$course[i]
          pos_aux <- pos_by_name(data$courses, aux)
          # Si el curso aún no ha sido reasignado y no es fijo
          if (periods[pos_aux] == 0 && !(pos_aux %in% fixed_indices)) {
            for (j in l_aux) {
              if(j == aux){
                l_aux <- delete_by_pos(l_aux, pos_aux, data)
              }
            }
            l_aux[length(l_aux) + 1] <- aux
            l[length(l) + 1] <- aux
          }
        }
      }
      l <- l[-1]
    }

    # Paso 3: Asignación de los cursos encontrados en orden inverso
    while (!(is_empty(l_aux))) {
      new_course <- l_aux[length(l_aux)]
      check <- TRUE
      pos_place <- 0
      # Determina el periodo máximo permitido según los prerrequisitos
      for (i in 1:length(relations$prerequisite)) {
        if(relations$prerequisite[i] == l_aux[length(l_aux)]){
          aux <- relations$course[i]
          pos_aux <- pos_by_name(data$courses, aux)
          if(check){
            if(periods[pos_aux] > pos_place){
              pos_place <- periods[pos_aux]
            }
          } else {
            if(periods[pos_aux] < pos_place){
              pos_place <- periods[pos_aux]
            }
          }
          check <- FALSE
        }
      }
      # Si no hay prerrequisitos asignados, usar el último periodo
      if(check){
        pos_place <- period
      } else{
        pos_place <- pos_place - 1
      }
      # Asignación del curso a un periodo válido
      pos_course <- pos_by_name(data$courses, new_course)
      if (pos_course %in% fixed_indices) {
        l_aux <- l_aux[-length(l_aux)]
        next
      }
      # Define el rango válido entre la ruta crítica y el máximo disponible
      if(paths[pos_course] == pos_place){
        pos_period <- pos_place
      } else{
        pos_period <- sample(paths[pos_course]:pos_place,1,replace=F)
      }
      # Asigna el periodo y elimina el curso de los pendientes
      periods[pos_course] <- pos_period
      pendientes <- pendientes[pendientes != data$courses[pos_course]]
      last <- length(l_aux)
      l_aux <- l_aux[-last]
    }
  }
  sol <- periods
  return(sol)
}

################ FIT ################

calculate_credits<-function(data){
  val <- 0
  for (i in data$credit) {
    val <- val + i
  }
  return(val)
}

normalize_objective<- function(val,min_credit,max_credit)  {
  z <- (val - min_credit)/(max_credit - min_credit)
  return(z)
}

curriculum<-function(sol, period, data){
  balance <- matrix(0,ncol = period)
  # Inicializa el balance de créditos por periodo
  for (i in 1:length(sol)) {
    pos <- sol[i]
    value <- data$credit[i]
    balance[pos] <- balance[pos] + value
  }
  return(balance)
}

fit<-function(sol, period, data){
  balance_aux <- matrix(0,ncol = period)
  for (i in 1:length(sol)) {
    pos <- sol[i]
    value <- data$credit[i]
    balance_aux[pos] <- balance_aux[pos] + value
  }
  if (period%%2 == 1){
    balance_aux <- cbind(balance_aux, balance_aux[period])
    period <- period + 1
  }
  balance <- matrix(0,ncol = (period/2))
  count <- 1
  for (i in 1:period) {
    balance[count] <- balance[count] + balance_aux[i]
    if (i%%2 == 0){
      count <- count + 1
    }
  }
  # Devuelve la suma de créditos por cada bloque bimestral
  return(balance)
}

improve_sol<-function(sol, period, data, alone, fixed_indices= c()){
  # Calcula la carga académica por nivel
  carga <- curriculum(sol, period, data)
  # Elimina la carga de los cursos que no tienen prerrequisitos para reubicar
  for (i in alone) {
    if (i %in% fixed_indices) next
    carga[sol[i]] <- carga[sol[i]] - data$credit[i]
  }

  # Reasigna los cursos sin prerrequisitos al periodo con menor carga
  for (i in alone) {
    if (i %in% fixed_indices) next
    aux <- carga[1]
    aux_pos <- 1
    # Primera pasada: busca el periodo impar con menor carga
    for (j in 1:period) {
      if(j%%2 == 1){
        if(carga[j] < aux){
          aux <- carga[j]
          aux_pos <- j
        }
      }
    }
    # Segunda pasada: busca el periodo par con menor carga (si mejora)
    for (j in 1:period) {
      if(j%%2 == 0){
        if(carga[j] < aux){
          aux <- carga[j]
          aux_pos <- j
        }
      }
    }
    # Asigna el curso al periodo con menor carga encontrada
    carga[aux_pos] <- carga[aux_pos] + data$credit[i]
    sol[i] <- aux_pos
  }
  return(sol)
}

################ Funcion Objetivo ################
minmax_of<-function(balance){
  max <- 1
  for (i in balance) {
    if(i > max){
      max <- i
    }
  }
  # Devuelve el valor máximo encontrado de la carga académica
  return(max)
}

balance_of<-function(balance){
  acum <- 0
  mean <- mean(balance)
  
  for (i in balance) {
    acum <- acum + (i - mean)^2
  }
  acum <- acum/length(balance)
  acum <- sqrt(acum)
  # Calcula la RECM de la carga académica por año
  return(acum)
}

multiobjective_function <- function(sol,period,data,min_c,max_c,min_l,max_l){
  p1 <- minmax_of(curriculum(sol, period, data))
  p1 <- normalize_objective(p1,min_l,max_l)
  p2 <- balance_of(fit(sol, period, data))
  p2 <- normalize_objective(p2,min_c,max_c)
  vector <- rbind(c(p1,p2))
  hypervolume <- computeHV(t(vector), ref.point = c(2,2))
  hypervolume <- 4 - hypervolume
  return(hypervolume)
}

hypervolume_function <- function(p1,p2){
  vector <- rbind(c(p1,p2))
  hypervolume <- computeHV(t(vector), ref.point = c(2,2))
  hypervolume <- 4 - hypervolume
  return(hypervolume)
}

################ GA ################
init_pob <- function(data, critical_paths, period, relations, population_size, alone, fixed_courses = NULL){
  pob <- list()
  # Crea la población inicial con soluciones aleatorias
  for (i in 1:population_size) {
    sol <- create_sol(data, critical_paths, period, relations, alone, fixed_courses)
    pob[[i]] <- sol
  }
  return(pob)
}

crossover_sol <- function(sol1, sol2, relation, period, fixed_indices = c()){
  cursos <- length(sol1)
  cross_sol <- matrix(0,ncol = cursos)
  check <- FALSE
  # Itera desde el último periodo hasta el primero
  for (i in period:1) {
    for (j in 1:cursos) {
       # Si es curso fijo, asignar directamente y continuar
      if (j %in% fixed_indices) {
        cross_sol[j] <- sol1[j]  
        next
      }
      # Decide aleatoriamente entre sol1 y sol2
      sol_select <- sample(1:2,1,replace=F) 
      # Si el curso j está asignado en el periodo actual en sol1
      if(sol1[j] == i){       
        # Si el curso no está cruzado, asigna el periodo de sol1
        if(cross_sol[j] == 0){      
          # Revisa las dependencias del curso j con otros cursos k    
          for (k in 1:cursos) {      
            # j es prerrequisito de k     
            if(relation[j,k] > 0){      
              # Si el curso k no está cruzado       
              if(cross_sol[k] == 0){ 
                # Si es curso fijo, mantenerlo fijo
                if (k %in% fixed_indices) {
                  cross_sol[k] <- sol1[k]  
                  next
                }      
                # Selecciona el valor entre sol1[k] y sol2[k] evaluando consistencia de prerequisitos
                if(sol_select == 1){
                  for(x in 1:cursos){
                    if(relation[k,x] > 0){
                      if ((cross_sol[x] >= sol1[k]) & (k != x)) {
                        # Si k → x y x ya fue asignado a un periodo mayor o igual que k, se activa la bandera
                        check <- TRUE
                      }
                    }
                  }
                  # Según si hay conflictos, toma sol2[k] o sol1[k]
                  if(check){
                    cross_sol[k] <- sol2[k]
                  } else{
                    cross_sol[k] <- sol1[k]
                  }
                  check <- FALSE
                } else{
                  for(x in 1:cursos){
                    if(relation[k,x] > 0){
                      if ((cross_sol[x] >= sol2[k]) & (k != x)) {
                        check <- TRUE
                      }
                    }
                  }
                  if(check){
                    cross_sol[k] <- sol1[k]
                  } else{
                    cross_sol[k] <- sol2[k]
                  }
                  check <- FALSE
                }
              }  
            }
          }
        }
      }
    }
  }
  return(cross_sol)
}

#============================================
# Algoritmo genético
#============================================
genetic_algorithm <- function(
    data,
    relations,
    period,
    cant_course,
    fixed_courses,
    crossover,
    mutation,
    mix,
    numb_generations,
    eval
) {
  # Crea un grafo a partir de un data frame de relaciones
  g <- graph_from_data_frame(relations, directed=TRUE, vertices=data)
  # Crea las relaciones entre cursos en el grafo 'g' considerando la cantidad total de cursos
  relation <- create_relation(g,cant_course)
  # Identifica los cursos que no tienen prerrequisitos ni están como prerrequisitos de otros cursos.
  alone <- create_alone(data,relation)
  # Calcula las rutas críticas como secuencias obligatorias de cursos que deben completarse en cierto orden
  critical_paths <- create_critical_paths(relation$In, cant_course)
  
  min_credit <- 0
  max_credit <- calculate_credits(data)
  min_load <- max_credit/period
  max_load <- 2*min_load
  
  fijos <- fixed_courses[!is.na(fixed_courses$period), ]
  fixed_indices <- which(data$courses %in% fijos$course)

  # Crea la población inicial
  inipob <- init_pob(data, critical_paths, period, relations, population_size, alone, fixed_courses)
  last_gen_pob <- inipob

  # Identifica la mejor solución de la población inicial
  bestfit <- 1
  if(eval){
    evalfit <- numeric()
    evalbest <- numeric()
    gen <- numeric()
  }
  
  for(i in 1:population_size){
    sol <- last_gen_pob[[i]]
    testfit <- multiobjective_function(sol,period,data,min_credit,max_credit,min_load,max_load)
    if(testfit <= bestfit){
      bestsol <- sol
      bestfit <- testfit
    }
    if(eval){
      evalfit <- c(evalfit, testfit)
      evalbest <- c(evalbest, bestfit)
      gen <- c(gen, 0)
    }
  }
  
  # Inicializa la lista de soluciones
  for(generation in 1:numb_generations){
    new_pob <- last_gen_pob
    count <- population_size
    # Crossover
    for (i in 1:crossover) {
      count <- count+1
      # Selecciona dos soluciones aleatorias de la última generación
      sol_select <- sample(1:population_size,2,replace=F)
      # Realiza el cruce entre las dos soluciones seleccionadas
      sol <- crossover_sol(last_gen_pob[[sol_select[1]]], last_gen_pob[[sol_select[2]]], relation$In,period,fixed_indices)
      # Mejora la solución generada
      sol <- improve_sol(sol, period, data, alone, fixed_indices)
      new_pob[[count]] <- sol
    }
    
    # Mutación
    for (i in 1:mutation) {
      count <- count+1
      # Selecciona una solución aleatoria de la última generación
      sol_select <- sample(1:population_size,1,replace=F)
      # Modifica la solución seleccionada
      sol <- last_gen_pob[[sol_select]]
      # Selecciona un nivel aleatorio para la modificación
      level <- sample(2:period, 1)
      # Si el nivel seleccionado es igual al periodo, crea una nueva solución
      if (level == period) {
        sol <- create_sol(data, critical_paths, period, relations, alone, fixed_courses)
      } else {
        # Modifica la solución en el nivel seleccionado
        sol <- modify_sol(sol,level,data, critical_paths,period, relations, fixed_indices)
        sol <- improve_sol(sol, period, data, alone, fixed_indices)
      }
      new_pob[[count]] <- sol
    }

    # Random
    for (i in 1:mix) {
      count <- count+1
      # Crea una nueva solución aleatoria
      sol <- create_sol(data, critical_paths, period, relations, alone, fixed_courses)
      new_pob[[count]] <- sol
    }
    
    # Evaluación de la nueva población
    soluciones <- matrix(0,nrow = count,ncol = 2)
    
    for (i in 1:count) {
      # Objetivo 1: Carga académica máxima por periodo
      p1 <- minmax_of(curriculum(new_pob[[i]], period, data))
      p1 <- normalize_objective(p1,min_load,max_load)
      # Objetivo 2: Balance de créditos
      p2 <- balance_of(fit(new_pob[[i]], period, data))
      p2 <- normalize_objective(p2,min_credit,max_credit)
      soluciones[i,1] <- p1
      soluciones[i,2] <- p2
    }
    
    # Ordenamiento no dominado
    ordenamiento_nodominado <- doNondominatedSorting(t(soluciones))$ranks
    ranks <- matrix(0,nrow = count,ncol = 2)
    level <- 1
    pos <- 0
    # Asigna el primer nivel de soluciones no dominadas
    while (validate_list(ranks[,1])) {
      for (i in 1:count) {
        if(ordenamiento_nodominado[i] == level){
          pos <- pos+1
          ranks[pos,1] <- level
          ranks[pos,2] <- i
        }
      }
      level <- level+1
    }
    # Selecciona las mejores soluciones para la nueva población
    last_gen_pob <- list()

    # Si hay un empate
    if(ranks[population_size,1] == ranks[population_size+1,1]){
      corta_en = ranks[population_size,1]
      soluciones_rank=soluciones[which((ordenamiento_nodominado==corta_en)),]
      distancia_aglomeracion=computeCrowdingDistance(t(soluciones_rank))
      last_level <- matrix(0,nrow = length(distancia_aglomeracion),ncol = 2)
      last_level[,1] <- distancia_aglomeracion
      pos <- 0
      for (i in 1:count) {
        if(ranks[i,1] == ranks[population_size,1]){
          pos <- pos+1
          last_level[pos,2] <- ranks[i,2]
        }
      }
      for(i in 1:population_size){
        if(ranks[i,1] < ranks[population_size,1]){
          last_gen_pob[i] <- new_pob[ranks[i,2]]
          point <- soluciones[ranks[i,2],]
          testfit <- hypervolume_function(point[1],point[2])
          if(testfit <= bestfit){
            bestsol <- new_pob[[ranks[i,2]]]
            bestfit <- testfit
          }
          if(eval){
            evalfit <- c(evalfit, testfit)
            evalbest <- c(evalbest, bestfit)
            gen <- c(gen, generation)
          }
        } else {
          aux <- -1
          pos <- 0
          for(j in 1:length(last_level[,1])){
            if(last_level[j,1] > aux){
              pos <- j
              aux <- last_level[j,1]
            }
          }
          last_gen_pob[i] <- new_pob[last_level[pos,2]]
          point <- soluciones[last_level[pos,2],]
          testfit <- hypervolume_function(point[1],point[2])
          if(testfit <= bestfit){
            bestsol <- new_pob[[last_level[pos,2]]]
            bestfit <- testfit
          }
          if(eval){
            evalfit <- c(evalfit, testfit)
            evalbest <- c(evalbest, bestfit)
            gen <- c(gen, generation)
          }
          last_level<-last_level[-pos,]
        }
      }
    } else {
      for(i in 1:population_size){
        last_gen_pob[i] <- new_pob[ranks[i,2]]
      }
    }
    
    if(generation == 1 | generation == 5 | generation == 10 | generation == 15 | generation == 20){
      sol <- matrix(0,nrow = population_size,ncol = 2)
      soluciones <- matrix(0,nrow = population_size,ncol = 2)
      for (j in 1:population_size) {
        p1 <- minmax_of(curriculum(last_gen_pob[[j]], period, data))
        p1_n <- normalize_objective(p1,min_load,max_load)
        p2 <- balance_of(fit(last_gen_pob[[j]], period, data))
        p2_n <- normalize_objective(p2,min_credit,max_credit)
        sol[j,1] <- p1
        sol[j,2] <- p2
        soluciones[j,1] <- p1_n
        soluciones[j,2] <- p2_n
      }
      ordenamiento_nodominado <- doNondominatedSorting(t(soluciones))$ranks
      sol_rank=sol[which((ordenamiento_nodominado==1)),]
      soluciones_rank=soluciones[which((ordenamiento_nodominado==1)),]
      
      if(length(soluciones_rank) == 2){
        if(generation == 1){
          gra_Gen <- c(gra_Gen, "Gen01")
        }
        if(generation == 5){
          gra_Gen <- c(gra_Gen, "Gen05")
        }
        if(generation == 10){
          gra_Gen <- c(gra_Gen, "Gen10")
        }
        if(generation == 15){
          gra_Gen <- c(gra_Gen, "Gen15")
        }
        if(generation == 20){
          gra_Gen <- c(gra_Gen, "Gen20")
        }
        gra_MM <- c(gra_MM, soluciones_rank[1])
        gra_Bal <- c(gra_Bal, soluciones_rank[2])
      }else{
        for(k in 1:length(soluciones_rank[,1])){
          if(generation == 1){
            gra_Gen <- c(gra_Gen, "Gen01")
          }
          if(generation == 5){
            gra_Gen <- c(gra_Gen, "Gen05")
          }
          if(generation == 10){
            gra_Gen <- c(gra_Gen, "Gen10")
          }
          if(generation == 15){
            gra_Gen <- c(gra_Gen, "Gen15")
          }
          if(generation == 20){
            gra_Gen <- c(gra_Gen, "Gen20")
          }
          gra_MM <- c(gra_MM, soluciones_rank[k,1])
          gra_Bal <- c(gra_Bal, soluciones_rank[k,2])
        }
      }
    }
    
  }
  solution <- list("courses" = data$courses, "credit" = data$credit, 
               "period" = last_gen_pob)
  if(eval)
    return(list(sol=solution, best=bestsol, fit=bestfit, evalfit=evalfit, evalbest=evalbest, gen=gen))
  else
    return(list(sol=solution, best=bestsol, fit=bestfit))
}

#============================================
# A. Inicialización
#============================================
args <- commandArgs(trailingOnly = TRUE)
input <- args[1]    
crossover_prob <- 0.4                       # Establece la tasa de cruce inicial
mutation_prob <- 0.4                        # Establece la tasa de mutación inicial
population_size <- 250                      # Establece el tamaño de la población inicial
numb_generations <- 20                      # Establece el número de generaciones a simular
eval <- TRUE

#============================================
# B. Lectura de datos
#============================================
data <- read_excel(input, sheet = 1)                        
colnames(data) <- colnames(data) %>%
  str_replace_all(c(
    "codigo" = "courses",
    "creditos" = "credit",
    "periodo" = "period",
    "tipo" = "type",
    "nombre" = "name"
  ))
                                                           
relations <- read_excel(input, sheet = 2)                  
colnames(relations) <- colnames(relations) %>%
  str_replace_all(c(
    "prerrequisito" = "prerequisite",
    "curso"         = "course"
  ))

variable <- read_excel(input, sheet = 3) 
colnames(variable) <- colnames(variable) %>%
  str_replace_all(c(
    "parametro" = "parameter",
    "valor"    = "value"
  ))

period <- as.numeric(variable$value[variable$parameter == "periodos"])    
cant_course <- length(data$courses)                        
fixed_courses <- data.frame(                               
  course = data$courses,
  period = data$period
)

min_credit <- 0
max_credit <- calculate_credits(data)
min_load <- max_credit/period
max_load <- 1.5*min_load

crossover <- population_size*crossover_prob
mutation <- population_size*mutation_prob
mix <- population_size - (crossover + mutation)
  
algorithm <- character()      # Nombre del algoritmo 
ga <- numeric()               # Valores asociados al algoritmo genético
tiempo <- numeric()           # Tiempos de ejecución 
minmax <- numeric()           # Objetivo de minimizar la diferencia entre carga máxima y mínima
balance <- numeric()          # Objetivo de balance general 
minmax_n <- numeric()         # Versión normalizada del objetivo minmax (escalado en [0,1])
balance_n <- numeric()        # Versión normalizada del objetivo balance (escalado en [0,1])
hypervolume <- numeric()      # Valores del hipervolumen 
list_sol <- list()            # Lista para almacenar soluciones encontradas 
gra_Gen <- character()        # Nombre de los archivos de gráficos 
gra_MM <- numeric()           # Valores de minmax graficados por generación
gra_Bal <- numeric()          # Valores de balance graficados por generación
pivote <- 1                   # Bandera para avanzar en iteraciones 

#============================================
# C. Algoritmo genético
#============================================

for(i in 1:1){
  record <- proc.time() 
  test <- genetic_algorithm(
    data = data,
    relations = relations,
    period = period,
    cant_course = cant_course,
    fixed_courses = fixed_courses,
    crossover = crossover,
    mutation = mutation,
    mix = mix,
    numb_generations = numb_generations,
    eval = eval
  )
  record <- proc.time()-record
  
  #============================================
  # D. Evaluación
  #============================================
  
  if(eval){
    
    sol <- matrix(0,nrow = population_size,ncol = 2)
    soluciones <- matrix(0,nrow = population_size,ncol = 2)
    
    for (j in 1:population_size) {
      p1 <- minmax_of(curriculum(test$sol$period[[j]], period, data))
      p1_n <- normalize_objective(p1,min_load,max_load)
      p2 <- balance_of(fit(test$sol$period[[j]], period, data))
      p2_n <- normalize_objective(p2,min_credit,max_credit)
      sol[j,1] <- p1
      sol[j,2] <- p2
      soluciones[j,1] <- p1_n
      soluciones[j,2] <- p2_n
    }
    ordenamiento_nodominado <- doNondominatedSorting(t(soluciones))$ranks
    sol_rank=sol[which((ordenamiento_nodominado==1)),]
    soluciones_rank=soluciones[which((ordenamiento_nodominado==1)),]
    
    if(length(soluciones_rank) == 2){
      list_sol[[pivote]] <- test$sol$period[[1]]
      pivote <- pivote + 1
      hv <- hypervolume_function(soluciones_rank[1],soluciones_rank[2])
      algorithm <- c(algorithm,"GA")
      ga <- c(ga, i)
      tiempo <- c(tiempo, record[3])
      minmax <- c(minmax, sol_rank[1])
      balance <- c(balance, sol_rank[2])
      minmax_n <- c(minmax_n, soluciones_rank[1])
      balance_n <- c(balance_n, soluciones_rank[2])
      hypervolume <- c(hypervolume, hv)
    }else{
      hv = 4 - computeHV(t(soluciones_rank), ref.point = c(2,2))
      for(k in 1:length(soluciones_rank[,1])){
        list_sol[[pivote]] <- test$sol$period[[k]]
        pivote <- pivote + 1
        algorithm <- c(algorithm,"GA")
        ga <- c(ga, i)
        tiempo <- c(tiempo, record[3])
        minmax <- c(minmax, sol_rank[k,1])
        balance <- c(balance, sol_rank[k,2])
        minmax_n <- c(minmax_n, soluciones_rank[k,1])
        balance_n <- c(balance_n, soluciones_rank[k,2])
        hypervolume <- c(hypervolume, hv)
      }
    }
  }
    new_sol <- soluciones_rank
    sort_sol <- sort(soluciones_rank[,1])
    for(i in 1:length(soluciones_rank[,1])){
      new_sol[i,1] <-  sort_sol[i]
      for(j in 1:length(soluciones_rank[,2])){
        if(sort_sol[i] == soluciones_rank[j,1]){
          new_sol[i,2] <- soluciones_rank[j,2]
        }
      }
    }
}

#============================================
# E. Archivo salida
#============================================

name <- args[2] 
pos <- select_pos(balance, minmax)

wb <- loadWorkbook(input)
data_original <- read.xlsx(input, sheet = 1)
data_original$periodo <- t(test$sol$period[[pos]])

# Restaurar nombres originales en español
colnames(data_original) <- recode(colnames(data_original),
  "courses" = "codigo",
  "credit"  = "creditos",
  "period"  = "periodo",
  "type"    = "tipo",
  "name"    = "nombre"
)

writeData(wb, sheet = 1, data_original, colNames = TRUE)
saveWorkbook(wb, name, overwrite = TRUE)