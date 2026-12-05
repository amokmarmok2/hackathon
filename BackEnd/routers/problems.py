from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
 
from DB import get_db, EcoProblem, User
from security import get_current_user
import checking
 
router = APIRouter(prefix="/api/problems", tags=["Eco Problems"])
 
 
@router.post("", response_model=checking.EcoProblemResponse, status_code=status.HTTP_201_CREATED)
def create_eco_problem(
    problem_in: checking.EcoProblemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    new_problem = EcoProblem(
        coordinates=problem_in.coordinates,
        description=problem_in.description,
        photo_url=problem_in.photo_url,
        author_id=current_user.id,
        pollution_score=problem_in.pollution_score if problem_in.pollution_score is not None else 0,
        trash_type=problem_in.trash_type if problem_in.trash_type else "Неизвестно",
        ai_advice=problem_in.ai_advice if problem_in.ai_advice else "Анализ недоступен"
    )
    db.add(new_problem)
    db.commit()
    db.refresh(new_problem)
    return new_problem
 
 
@router.get("", response_model=List[checking.EcoProblemResponse])
def get_all_problems(db: Session = Depends(get_db)):
    return db.query(EcoProblem).filter(EcoProblem.status != "resolved").all()
 
 
@router.patch("/{problem_id}/status", response_model=checking.EcoProblemResponse)
def update_problem_status(
    problem_id: int,
    status_update: checking.EcoProblemUpdateStatus,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    problem = db.query(EcoProblem).filter(EcoProblem.id == problem_id).first()
    if not problem:
        raise HTTPException(status_code=404, detail="Проблема не найдена")
 
    problem.status = status_update.status
    db.commit()
    db.refresh(problem)
    return problem
 
