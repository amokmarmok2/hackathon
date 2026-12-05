.PHONY: migrate seed run backup restore

PY := $(shell [ -x $(HOME)/Projects/myenv/bin/python ] && echo $(HOME)/Projects/myenv/bin/python || echo python3)

migrate:
	cd BackEnd && $(PY) migrate.py

seed:
	cd BackEnd && $(PY) seed.py

run:
	./start.sh

backup:
	mkdir -p backups
	sqlite3 BackEnd/CompanyofVolonteer.db ".backup backups/eco_$$(date +%Y%m%d_%H%M%S).db"

restore:
	@test -n "$(FILE)" || (echo "Usage: make restore FILE=backups/eco_xxx.db" && exit 1)
	cp "$(FILE)" BackEnd/CompanyofVolonteer.db

