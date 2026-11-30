class Modalidade{
    #id
    #nome
    #local
    #gen
    #tipo
    #min 
    #max
    constructor(id, nome, local, gen, tipo, min, max){
        this.#id = id
        this.#nome = nome
        this.#local = local
        this.#gen = gen
        this.#tipo = tipo
        this.#min = min
        this.#max = max
    }

    get id() {
        return this.#id
    }

    set id(num) {
        this.#id = num
    }

    get nome() {
        return this.#nome
    }

    set nome(name) {
        this.#nome = name
    }

    get local() {
        return this.#local
    }

    set local(nome) {
        this.#local = nome
    }

    get gen() {
        return this.#gen
    }

    set gen(genero) {
        this.#gen = genero
    }

    get tipo() {
        return this.#tipo
    }

    set tipo(nome) {
        this.#tipo = nome
    }

    get min() {
        return this.#min
    }

    set min(num) {
        this.#min = num
    }

    get max() {
        return this.#max
    }

    set max(num) {
        this.#max = num
    }
}

module.exports = Modalidade