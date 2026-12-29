"""Integration tests for Admission Enquiry capture, security, rate limiting, and admin CMS APIs."""

from fastapi.testclient import TestClient


def _sample_payload(**overrides):
    data = {
        "parent_name": "Karthik Subramanian",
        "mobile_number": "+91 98765 43210",
        "email": "karthik.parent@example.com",
        "student_name": "Ananya Karthik",
        "seeking_class": "Class III",
        "academic_year": "2027-2028",
        "message": "Looking for admission details and school transport information.",
    }
    data.update(overrides)
    return data


def test_public_submit_and_admin_lifecycle(client: TestClient, auth_headers: dict):
    # Public submission succeeds without authentication
    res = client.post("/api/v1/public/admission-enquiries", json=_sample_payload())
    assert res.status_code == 201
    body = res.json()
    assert "Thank You for Your Enquiry!" in body["message"]
    assert "Our school team has received your admission enquiry." in body["message"]
    assert body["academic_year"] == "2027-2028"
    assert "mobile_number" not in body
    assert "parent_name" not in body
    enquiry_id = body["id"]

    # Admin endpoints require authentication
    assert client.get("/api/v1/admin/admission-enquiries").status_code == 401
    assert client.patch(f"/api/v1/admin/admission-enquiries/{enquiry_id}", json={"status": "CONTACTED"}).status_code == 401
    assert client.delete(f"/api/v1/admin/admission-enquiries/{enquiry_id}").status_code == 401

    # Admin lists and searches saved enquiry
    list_res = client.get(
        "/api/v1/admin/admission-enquiries",
        params={"search": "Ananya"},
        headers=auth_headers,
    )
    assert list_res.status_code == 200
    items = list_res.json()["items"]
    assert len(items) == 1
    assert items[0]["id"] == enquiry_id
    assert items[0]["status"] == "NEW"
    assert items[0]["parent_name"] == "Karthik Subramanian"
    assert items[0]["seeking_class"] == "Class III"

    # Admin marks enquiry as contacted with follow-up notes
    patch_res = client.patch(
        f"/api/v1/admin/admission-enquiries/{enquiry_id}",
        json={"status": "CONTACTED", "admin_notes": "Spoke with parent on phone."},
        headers=auth_headers,
    )
    assert patch_res.status_code == 200
    updated = patch_res.json()
    assert updated["status"] == "CONTACTED"
    assert updated["admin_notes"] == "Spoke with parent on phone."
    assert updated["contacted_at"] is not None

    # Admin deletes enquiry permanently
    del_res = client.delete(
        f"/api/v1/admin/admission-enquiries/{enquiry_id}",
        headers=auth_headers,
    )
    assert del_res.status_code == 200

    after_list = client.get("/api/v1/admin/admission-enquiries", headers=auth_headers)
    assert after_list.status_code == 200
    assert after_list.json()["meta"]["total_items"] == 0


def test_duplicate_prevention_and_validation(client: TestClient):
    first = client.post("/api/v1/public/admission-enquiries", json=_sample_payload())
    assert first.status_code == 201

    # Identical phone (formatted differently) + same student (case-insensitive) + same class is blocked
    dup = client.post(
        "/api/v1/public/admission-enquiries",
        json=_sample_payload(mobile_number="9876543210", student_name="  ananya   karthik "),
    )
    assert dup.status_code == 409

    # Different sibling / class with same parent mobile succeeds
    sibling = client.post(
        "/api/v1/public/admission-enquiries",
        json=_sample_payload(student_name="Rohan Karthik", seeking_class="LKG", email=""),
    )
    assert sibling.status_code == 201

    # Invalid phone and invalid class are rejected with 422
    bad_phone = client.post(
        "/api/v1/public/admission-enquiries",
        json=_sample_payload(mobile_number="12345"),
    )
    assert bad_phone.status_code == 422

    bad_class = client.post(
        "/api/v1/public/admission-enquiries",
        json=_sample_payload(seeking_class="Graduate"),
    )
    assert bad_class.status_code == 422

    bad_email = client.post(
        "/api/v1/public/admission-enquiries",
        json=_sample_payload(email="not-an-email"),
    )
    assert bad_email.status_code == 422


def test_enquiry_rate_limit(client: TestClient):
    for idx in range(5):
        res = client.post(
            "/api/v1/public/admission-enquiries",
            json=_sample_payload(student_name=f"Student {idx}"),
        )
        assert res.status_code == 201

    limited = client.post(
        "/api/v1/public/admission-enquiries",
        json=_sample_payload(student_name="Student Blocked"),
    )
    assert limited.status_code == 429
    assert "Retry-After" in limited.headers
