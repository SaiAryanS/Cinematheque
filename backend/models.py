from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class Filters(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    page: int = Field(1, ge=1, le=500)
    query: str | None = Field(
        None, min_length=1, max_length=100, pattern=r"^[^\x00-\x1f]+$"
    )
    year: int | None = Field(None, ge=1870, le=2100)
    genre: int | None = Field(None, ge=1, le=999999)
    language: str | None = Field(None, pattern="^[a-z]{2}$")
    sort: Literal["popular", "newest", "oldest", "title"] | None = None

    @model_validator(mode="after")
    def separate_search(self):
        if self.query and (self.genre or self.language or self.sort):
            raise ValueError("Search supports year only")
        return self


class Discovery(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    page: int = Field(1, ge=1, le=4)
    movie: int | None = Field(None, gt=0, le=2147483647)
    feed: Literal["recommendations", "similar"] = "recommendations"
    keyword: str | None = Field(None, min_length=1, max_length=80, pattern=r"^[^\x00-\x1f]+$")
    genre: int | None = Field(None, gt=0, le=999999)
    cast: int | None = Field(None, gt=0, le=2147483647)
    crew: int | None = Field(None, gt=0, le=2147483647)
    language: str | None = Field(None, pattern="^[a-z]{2}$")
    country: str | None = Field(None, pattern="^[A-Z]{2}$")
    start: int | None = Field(None, ge=1800, le=2100)
    end: int | None = Field(None, ge=1800, le=2109)
    minimum: int = Field(1, ge=1, le=9999)
    maximum: int | None = Field(None, ge=1, le=9999)
    rated: bool = False


class ApiError(BaseModel):
    code: str
    message: str


class Genre(BaseModel):
    id: int
    name: str


class Language(BaseModel):
    code: str
    name: str


class Country(BaseModel):
    code: str
    name: str


class Images(BaseModel):
    base: str = ""
    posters: list[str] = []
    backdrops: list[str] = []


class Catalogue(BaseModel):
    genres: list[Genre]
    languages: list[Language]
    images: Images


class MovieImage(BaseModel):
    path: str


class FilmImages(BaseModel):
    backdrops: list[MovieImage] = []
    posters: list[MovieImage] = []


class Summary(BaseModel):
    id: int = Field(gt=0)
    title: str
    original: str | None = None
    year: int | None = None
    language: str | None = None
    poster: MovieImage | None = None


class Credit(BaseModel):
    id: int | None = None
    name: str
    role: str | None = None


class Video(BaseModel):
    site: Literal["YouTube", "Vimeo"]
    key: str
    official: bool = False


class Film(Summary):
    keywords: list[str] = []
    releaseDate: str | None = None
    alternateTitles: list[str] = []
    backdrop: MovieImage | None = None
    runtime: int | None = None
    genres: list[Genre] = []
    countries: list[Country] = []
    synopsis: str | None = None
    rating: float | None = None
    votes: int | None = None
    cast: list[Credit] = []
    crew: list[Credit] = []
    trailers: list[Video] = []
    related: list[Summary] = []


class Results(BaseModel):
    page: int
    pages: int
    total: int
    films: list[Summary]


class Person(BaseModel):
    id: int = Field(gt=0)
    name: str
    portrait: MovieImage | None = None
    department: str | None = None


class People(BaseModel):
    results: list[Person]
    pages: int


class DirectedFilm(Summary):
    backdrop: MovieImage | None = None


class Profile(Person):
    birthday: str | None = None
    deathday: str | None = None
    birthplace: str | None = None
    films: list[DirectedFilm]
